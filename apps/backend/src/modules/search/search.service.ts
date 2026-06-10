import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

type SearchType = 'song' | 'artist' | 'album' | 'theme' | 'all';

@Injectable()
export class SearchService {
  private readonly CACHE_TTL = 180; // 3 minutes

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async search(query: string, type: SearchType = 'all', page: number = 1, limit: number = 20) {
    const cacheKey = `search:${type}:${query}:${page}:${limit}`;
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    const offset = (page - 1) * limit;
    const results: Record<string, unknown> = {};

    const sanitized = query.replace(/[^\w\s]/g, '').trim();
    if (!sanitized) return { songs: [], artists: [], albums: [], themes: [] };

    const tsQuery = sanitized.split(/\s+/).join(' & ');

    if (type === 'song' || type === 'all') {
      const [songs, songsTotal] = await Promise.all([
        this.prisma.$queryRaw<unknown[]>`
          SELECT s.id, s.title, s."playCount", s."likeCount", s."coverKey",
                 a."stageName" AS "artistName", g.name AS "genreName"
          FROM songs s
          LEFT JOIN artists a ON a.id = s."artistId"
          LEFT JOIN genres g ON g.id = s."genreId"
          WHERE s."searchVec" @@ to_tsquery('english', ${tsQuery})
          ORDER BY ts_rank(s."searchVec", to_tsquery('english', ${tsQuery})) DESC,
                   s."playCount" DESC
          LIMIT ${limit} OFFSET ${offset}
        `,
        this.prisma.$queryRaw<[{ count: bigint }]>`
          SELECT COUNT(*) FROM songs WHERE "searchVec" @@ to_tsquery('english', ${tsQuery})
        `,
      ]);
      results.songs = { data: songs, total: Number(songsTotal[0].count) };
    }

    if (type === 'artist' || type === 'all') {
      const [artists, artistsTotal] = await Promise.all([
        this.prisma.$queryRaw<unknown[]>`
          SELECT a.id, a."stageName", a.bio, a."avatarKey", u.id AS "userId"
          FROM artists a
          LEFT JOIN users u ON u.id = a."userId"
          WHERE a."searchVec" @@ to_tsquery('english', ${tsQuery})
          ORDER BY ts_rank(a."searchVec", to_tsquery('english', ${tsQuery})) DESC
          LIMIT ${limit} OFFSET ${offset}
        `,
        this.prisma.$queryRaw<[{ count: bigint }]>`
          SELECT COUNT(*) FROM artists WHERE "searchVec" @@ to_tsquery('english', ${tsQuery})
        `,
      ]);
      results.artists = { data: artists, total: Number(artistsTotal[0].count) };
    }

    if (type === 'album' || type === 'all') {
      const [albums, albumsTotal] = await Promise.all([
        this.prisma.$queryRaw<unknown[]>`
          SELECT al.id, al.title, al."releaseYear", al."coverKey",
                 a."stageName" AS "artistName"
          FROM albums al
          LEFT JOIN artists a ON a.id = al."artistId"
          WHERE al."searchVec" @@ to_tsquery('english', ${tsQuery})
          ORDER BY ts_rank(al."searchVec", to_tsquery('english', ${tsQuery})) DESC
          LIMIT ${limit} OFFSET ${offset}
        `,
        this.prisma.$queryRaw<[{ count: bigint }]>`
          SELECT COUNT(*) FROM albums WHERE "searchVec" @@ to_tsquery('english', ${tsQuery})
        `,
      ]);
      results.albums = { data: albums, total: Number(albumsTotal[0].count) };
    }

    if (type === 'theme' || type === 'all') {
      const themes = await this.prisma.theme.findMany({
        where: { name: { contains: query, mode: 'insensitive' } },
        take: limit,
        skip: offset,
      });
      results.themes = { data: themes, total: themes.length };
    }

    await this.redis.setJson(cacheKey, results, this.CACHE_TTL);
    return results;
  }
}
