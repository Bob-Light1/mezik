import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { R2Service } from '../media/r2.service';
import { AppConfig } from '../../config/configuration';
import { CreateSongDto, UpdateSongDto, QuerySongsDto } from './dto/song.dto';
import { QUEUES, JOBS } from '../../common/constants/queues';

const SONG_CACHE_TTL = 3600; // 1 hour
// Stream tokens (and the segment URLs they unlock) must outlive a full track
// play, since hls.js loads a VOD playlist once and replays its segments.
const STREAM_TOKEN_TTL_SECONDS = 6 * 60 * 60; // 6 hours
const PREVIEW_URL_TTL_SECONDS = 3600;
const DOWNLOAD_URL_TTL_SECONDS = 300;
// Bitrate ladder produced by MediaProcessor — also the allow-list that prevents
// the :variant path segment from being used to read arbitrary R2 keys.
const ALLOWED_HLS_VARIANTS = ['128k', '256k', '320k'];

interface StreamTokenPayload {
  sub: string;
  songId: string;
  purpose: 'stream';
}

@Injectable()
export class SongsService {
  private readonly logger = new Logger(SongsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly r2: R2Service,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppConfig, true>,
    @InjectQueue(QUEUES.ANALYTICS) private readonly analyticsQueue: Queue,
  ) {}

  async findAll(query: QuerySongsDto) {
    const { page, limit, artistId, genreId, isPublished } = query;
    const where = {
      ...(artistId && { artistId }),
      ...(genreId && { genreId }),
      ...(isPublished !== undefined && { isPublished }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.song.findMany({
        where,
        include: { artist: true, genre: true, themes: { include: { theme: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.song.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const cacheKey = `song:${id}:metadata`;
    const cached = await this.redis.getJson<object>(cacheKey);
    if (cached) return cached;

    const song = await this.prisma.song.findUnique({
      where: { id },
      include: {
        artist: true,
        album: true,
        genre: true,
        themes: { include: { theme: true } },
        _count: { select: { likes: true, lyrics: true } },
      },
    });
    if (!song) throw new NotFoundException('Song not found');

    await this.redis.setJson(cacheKey, song, SONG_CACHE_TTL);
    return song;
  }

  async create(dto: CreateSongDto) {
    const { themeIds, ...songData } = dto;
    const song = await this.prisma.song.create({
      data: {
        ...songData,
        ...(themeIds && {
          themes: { create: themeIds.map((themeId) => ({ themeId })) },
        }),
      },
      include: { artist: true, genre: true },
    });
    return song;
  }

  async update(id: string, dto: UpdateSongDto, requestingUserId: string, isAdmin: boolean) {
    const song = await this.prisma.song.findUnique({ where: { id } });
    if (!song) throw new NotFoundException('Song not found');

    // Only admin or the song's owning artist may update
    if (!isAdmin) {
      const artist = await this.prisma.artist.findUnique({ where: { id: song.artistId } });
      if (!artist || artist.userId !== requestingUserId)
        throw new ForbiddenException('Access denied');
    }

    const { themeIds, ...songData } = dto;

    const updated = await this.prisma.song.update({
      where: { id },
      data: {
        ...songData,
        ...(themeIds && {
          themes: {
            deleteMany: {},
            create: themeIds.map((themeId) => ({ themeId })),
          },
        }),
      },
      include: { artist: true, genre: true, themes: { include: { theme: true } } },
    });

    await this.redis.del(`song:${id}:metadata`);
    return updated;
  }

  async remove(id: string) {
    const song = await this.prisma.song.findUnique({ where: { id } });
    if (!song) throw new NotFoundException('Song not found');

    // Remove media from R2 before deleting the DB record
    if (song.audioKey) await this.r2.deleteObject(song.audioKey);
    if (song.coverKey) await this.r2.deleteObject(song.coverKey);
    if (song.hlsKey) await this.r2.deleteObject(song.hlsKey);
    if (song.previewKey) await this.r2.deleteObject(song.previewKey);

    await this.prisma.song.delete({ where: { id } });
    await this.redis.del(`song:${id}:metadata`);
    return { message: 'Song deleted' };
  }

  /**
   * Resolves what a caller may play and how to fetch it, then enqueues a
   * debounced play-count increment for authenticated listeners.
   *
   * - Anonymous → a presigned URL to the 30-second MP3 preview (a single
   *   object, so a plain presigned URL is sufficient).
   * - Authenticated → an adaptive HLS manifest URL served by this API. Because
   *   HLS spans many private objects (master + variant playlists + .ts
   *   segments), we cannot presign just the master; instead the manifest
   *   endpoints rewrite child URIs on the fly (variants point back here,
   *   segments become presigned R2 URLs), gated by a short-lived stream token.
   * - Authenticated but not yet transcoded → a presigned URL to the original
   *   upload as a graceful fallback.
   */
  async getStreamUrl(id: string, userId?: string) {
    const song = await this.prisma.song.findUnique({ where: { id } });
    if (!song) throw new NotFoundException('Song not found');

    if (!userId) {
      if (!song.previewKey) throw new NotFoundException('Audio not yet processed');
      const url = await this.r2.getPresignedUrl(
        song.previewKey,
        undefined,
        PREVIEW_URL_TTL_SECONDS,
      );
      return { type: 'preview' as const, url, expiresIn: PREVIEW_URL_TTL_SECONDS };
    }

    if (song.hlsKey) {
      const token = await this.signStreamToken(userId, id);
      const appUrl = this.config.get('APP_URL', { infer: true });
      const url = `${appUrl}/api/v1/songs/${id}/hls/master.m3u8?st=${encodeURIComponent(token)}`;
      await this.enqueuePlayCount(id, userId);
      return { type: 'hls' as const, url, expiresIn: STREAM_TOKEN_TTL_SECONDS };
    }

    if (song.audioKey) {
      const url = await this.r2.getPresignedUrl(song.audioKey, undefined, PREVIEW_URL_TTL_SECONDS);
      await this.enqueuePlayCount(id, userId);
      return { type: 'file' as const, url, expiresIn: PREVIEW_URL_TTL_SECONDS };
    }

    throw new NotFoundException('Audio not yet processed');
  }

  /**
   * Serves the master playlist, rewriting each variant URI to an authenticated
   * variant endpoint on this API (carrying the same stream token). Returns the
   * raw m3u8 body as a string for the controller to emit verbatim.
   */
  async getMasterPlaylist(id: string, token: string): Promise<string> {
    this.verifyStreamToken(token, id);

    const song = await this.prisma.song.findUnique({
      where: { id },
      select: { hlsKey: true },
    });
    if (!song?.hlsKey) throw new NotFoundException('Stream not available');

    const master = await this.r2.getObjectText(song.hlsKey);
    const appUrl = this.config.get('APP_URL', { infer: true });
    const encodedToken = encodeURIComponent(token);

    return master
      .split('\n')
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return line;
        // A URI line points at a variant playlist; resolve its bitrate folder.
        const variant = path.basename(path.dirname(trimmed));
        return `${appUrl}/api/v1/songs/${id}/hls/${variant}/index.m3u8?st=${encodedToken}`;
      })
      .join('\n');
  }

  /**
   * Serves a variant (bitrate) playlist, rewriting each segment URI to a
   * presigned R2 URL so the player streams segment bytes directly from the
   * edge — never proxied through this server.
   */
  async getVariantPlaylist(id: string, variant: string, token: string): Promise<string> {
    this.verifyStreamToken(token, id);
    if (!ALLOWED_HLS_VARIANTS.includes(variant)) {
      throw new NotFoundException('Unknown stream variant');
    }

    const playlist = await this.r2.getObjectText(`songs/${id}/hls/${variant}/index.m3u8`);

    const rewritten = await Promise.all(
      playlist.split('\n').map(async (line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return line;
        // A URI line points at a media segment, stored alongside the playlist.
        const segmentKey = `songs/${id}/hls/${variant}/${path.basename(trimmed)}`;
        return this.r2.getPresignedUrl(segmentKey, undefined, STREAM_TOKEN_TTL_SECONDS);
      }),
    );

    return rewritten.join('\n');
  }

  private async signStreamToken(userId: string, songId: string): Promise<string> {
    const payload: StreamTokenPayload = { sub: userId, songId, purpose: 'stream' };
    return this.jwt.signAsync(payload, {
      secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
      expiresIn: STREAM_TOKEN_TTL_SECONDS,
    });
  }

  private verifyStreamToken(token: string, songId: string): void {
    let payload: StreamTokenPayload;
    try {
      payload = this.jwt.verify<StreamTokenPayload>(token, {
        secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired stream token');
    }
    if (payload.purpose !== 'stream' || payload.songId !== songId) {
      throw new UnauthorizedException('Stream token does not authorize this resource');
    }
  }

  private async enqueuePlayCount(songId: string, userId: string): Promise<void> {
    // Debounced via a time-bucketed jobId so rapid replays collapse to one increment.
    await this.analyticsQueue.add(
      JOBS.INCREMENT_PLAYS,
      { songId },
      {
        delay: 30_000,
        jobId: `play:${songId}:${userId}:${Math.floor(Date.now() / 30_000)}`,
      },
    );
  }

  async likeSong(songId: string, userId: string) {
    const song = await this.prisma.song.findUnique({ where: { id: songId } });
    if (!song) throw new NotFoundException('Song not found');

    const existing = await this.prisma.like.findUnique({
      where: { idx_likes_song_user: { userId, songId } },
    });

    if (existing) {
      await this.prisma.$transaction([
        this.prisma.like.delete({ where: { id: existing.id } }),
        this.prisma.song.update({ where: { id: songId }, data: { likeCount: { decrement: 1 } } }),
      ]);
      await this.redis.del(`song:${songId}:metadata`);
      return { liked: false };
    }

    await this.prisma.$transaction([
      this.prisma.like.create({ data: { userId, songId } }),
      this.prisma.song.update({ where: { id: songId }, data: { likeCount: { increment: 1 } } }),
    ]);
    await this.redis.del(`song:${songId}:metadata`);
    return { liked: true };
  }

  async shareSong(songId: string, userId: string, platform?: string) {
    const song = await this.prisma.song.findUnique({ where: { id: songId } });
    if (!song) throw new NotFoundException('Song not found');
    await this.prisma.share.create({ data: { userId, songId, platform } });
    return { message: 'Share recorded' };
  }

  async getDownloadUrl(id: string, _userId: string) {
    const song = await this.prisma.song.findUnique({ where: { id } });
    if (!song || !song.audioKey) throw new NotFoundException('Song not found or audio unavailable');

    const url = await this.r2.getPresignedUrl(song.audioKey, undefined, DOWNLOAD_URL_TTL_SECONDS);
    await this.prisma.song.update({ where: { id }, data: { downloadCount: { increment: 1 } } });
    return { url, expiresIn: DOWNLOAD_URL_TTL_SECONDS };
  }
}
