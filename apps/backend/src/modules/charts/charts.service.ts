import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

const SONG_SELECT = {
  id: true,
  title: true,
  playCount: true,
  likeCount: true,
  downloadCount: true,
  coverKey: true,
  releaseDate: true,
  artist: { select: { id: true, stageName: true } },
  genre: { select: { id: true, name: true } },
};

@Injectable()
export class ChartsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getNew(limit = 20) {
    const cacheKey = `charts:new:${limit}`;
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    // New releases feed: most recently published songs (idx_songs_created_at).
    // Ordering by the nullable releaseDate would surface unset dates (NULLS FIRST) first.
    const data = await this.prisma.song.findMany({
      where: { isPublished: true },
      select: SONG_SELECT,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    await this.redis.setJson(cacheKey, data, 300); // 5 min
    return data;
  }

  async getBest(limit = 20) {
    const cacheKey = `charts:best:${limit}`;
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    const data = await this.prisma.song.findMany({
      where: { isPublished: true },
      select: SONG_SELECT,
      orderBy: { likeCount: 'desc' },
      take: limit,
    });

    await this.redis.setJson(cacheKey, data, 900); // 15 min
    return data;
  }

  async getTrending(limit = 20) {
    const cacheKey = `charts:trending:${limit}`;
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    // Trending = highest play count over the last 7 days (approximated via play count since we
    // don't store per-day counters; a future migration can add a plays_7d column from analytics)
    const data = await this.prisma.song.findMany({
      where: { isPublished: true },
      select: SONG_SELECT,
      orderBy: { playCount: 'desc' },
      take: limit,
    });

    await this.redis.setJson(cacheKey, data, 300); // 5 min
    return data;
  }
}
