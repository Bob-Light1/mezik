import { SearchService } from './search.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';
import { createRedisMock, MockRedis } from '../../test/redis.mock';

describe('SearchService', () => {
  let service: SearchService;
  let prisma: MockPrisma;
  let redis: MockRedis;

  beforeEach(() => {
    prisma = createPrismaMock();
    redis = createRedisMock();
    service = new SearchService(prisma, redis);
  });

  it('returns cached results without querying', async () => {
    const cached = { songs: { data: [], total: 0 } };
    redis.getJson.mockResolvedValue(cached);

    await expect(service.search('drake')).resolves.toBe(cached);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('short-circuits to empty results when the query has no searchable characters', async () => {
    redis.getJson.mockResolvedValue(null);

    const result = await service.search('!!!', 'all');

    expect(result).toEqual({ songs: [], artists: [], albums: [], themes: [] });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('runs a full-text song query and shapes the result', async () => {
    redis.getJson.mockResolvedValue(null);
    const songs = [{ id: 's1', title: 'Hit' }];
    prisma.$queryRaw
      .mockResolvedValueOnce(songs as never) // data rows
      .mockResolvedValueOnce([{ count: 2n }] as never); // count

    const result = (await service.search('hit', 'song')) as Record<string, unknown>;

    expect(result.songs).toEqual({ data: songs, total: 2 });
    expect(redis.setJson).toHaveBeenCalled();
  });

  it('searches themes with a case-insensitive contains match', async () => {
    redis.getJson.mockResolvedValue(null);
    const themes = [{ id: 't1', name: 'Summer' }];
    prisma.theme.findMany.mockResolvedValue(themes as never);

    const result = (await service.search('summer', 'theme')) as Record<string, unknown>;

    expect(result.themes).toEqual({ data: themes, total: 1 });
  });
});
