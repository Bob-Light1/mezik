import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CreateLyricsDto, UpdateLyricsDto, TranslateLyricsDto } from './dto/lyrics.dto';
import { QUEUES, JOBS } from '../../common/constants/queues';

const LYRICS_CACHE_TTL = 86400; // 24 hours
const TRANSLATION_CACHE_TTL = 604800; // 7 days

@Injectable()
export class LyricsService {
  private readonly logger = new Logger(LyricsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    @InjectQueue(QUEUES.LYRICS_AI) private readonly lyricsQueue: Queue,
  ) {}

  async findBySong(songId: string, lang?: string) {
    const cacheKey = `lyrics:${songId}:${lang ?? 'all'}`;
    const cached = await this.redis.getJson<object>(cacheKey);
    if (cached) return cached;

    const lyrics = await this.prisma.lyrics.findMany({
      where: { songId, ...(lang && { lang }) },
    });

    await this.redis.setJson(cacheKey, lyrics, LYRICS_CACHE_TTL);
    return lyrics;
  }

  async getTranslation(lyricsId: string, targetLang: string) {
    const cacheKey = `translation:${lyricsId}:${targetLang}`;
    const cached = await this.redis.getJson<object>(cacheKey);
    if (cached) return cached;

    const translation = await this.prisma.lyricsTranslation.findUnique({
      where: { lyricsId_targetLang: { lyricsId, targetLang } },
    });
    if (!translation) throw new NotFoundException('Translation not found');

    if (translation.status === 'DONE') {
      await this.redis.setJson(cacheKey, translation, TRANSLATION_CACHE_TTL);
    }

    return translation;
  }

  async create(dto: CreateLyricsDto) {
    const existing = await this.prisma.lyrics.findUnique({
      where: { songId_lang: { songId: dto.songId, lang: dto.lang } },
    });
    if (existing) throw new ConflictException(`Lyrics already exist for lang "${dto.lang}"`);

    return this.prisma.lyrics.create({ data: dto });
  }

  async update(id: string, dto: UpdateLyricsDto) {
    const lyrics = await this.prisma.lyrics.findUnique({ where: { id } });
    if (!lyrics) throw new NotFoundException('Lyrics not found');

    const updated = await this.prisma.lyrics.update({ where: { id }, data: dto });
    await this.redis.del(`lyrics:${lyrics.songId}:${lyrics.lang}`, `lyrics:${lyrics.songId}:all`);
    return updated;
  }

  async remove(id: string) {
    const lyrics = await this.prisma.lyrics.findUnique({ where: { id } });
    if (!lyrics) throw new NotFoundException('Lyrics not found');
    await this.prisma.lyrics.delete({ where: { id } });
    await this.redis.del(`lyrics:${lyrics.songId}:${lyrics.lang}`, `lyrics:${lyrics.songId}:all`);
    return { message: 'Lyrics deleted' };
  }

  /**
   * Enqueues an async translation job and returns 202 immediately.
   * The user is notified via WebSocket when translation completes.
   */
  async requestTranslation(lyricsId: string, dto: TranslateLyricsDto, userId: string) {
    const lyrics = await this.prisma.lyrics.findUnique({ where: { id: lyricsId } });
    if (!lyrics) throw new NotFoundException('Lyrics not found');

    // Upsert the translation record in PENDING state
    await this.prisma.lyricsTranslation.upsert({
      where: { lyricsId_targetLang: { lyricsId, targetLang: dto.targetLang } },
      create: { lyricsId, targetLang: dto.targetLang, status: 'PENDING' },
      update: { status: 'PENDING', translatedContent: null },
    });

    await this.lyricsQueue.add(JOBS.TRANSLATE_LYRICS, {
      lyricsId,
      targetLang: dto.targetLang,
      userId,
    });

    return { message: 'Translation queued', status: 'PENDING' };
  }
}
