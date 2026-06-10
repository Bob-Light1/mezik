import { ChartsService } from './charts.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';
import { createRedisMock, MockRedis } from '../../test/redis.mock';

describe('ChartsService', () => {
  let service: ChartsService;
  let prisma: MockPrisma;
  let redis: MockRedis;

  beforeEach(() => {
    prisma = createPrismaMock();
    redis = createRedisMock();
    service = new ChartsService(prisma, redis);
  });

  describe('getNew', () => {
    it('returns the cached payload without touching the database', async () => {
      const cached = [{ id: 's1' }];
      redis.getJson.mockResolvedValue(cached);

      const result = await service.getNew(20);

      expect(result).toBe(cached);
      expect(prisma.song.findMany).not.toHaveBeenCalled();
    });

    it('queries the database and caches the result on a cache miss', async () => {
      const songs = [{ id: 's1' }, { id: 's2' }];
      redis.getJson.mockResolvedValue(null);
      prisma.song.findMany.mockResolvedValue(songs as never);

      const result = await service.getNew(20);

      expect(result).toEqual(songs);
      expect(prisma.song.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { createdAt: 'desc' }, take: 20 }),
      );
      expect(redis.setJson).toHaveBeenCalledWith('charts:new:20', songs, 300);
    });
  });

  describe('getBest', () => {
    it('orders by likeCount and caches for 15 minutes', async () => {
      redis.getJson.mockResolvedValue(null);
      prisma.song.findMany.mockResolvedValue([] as never);

      await service.getBest(10);

      expect(prisma.song.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { likeCount: 'desc' }, take: 10 }),
      );
      expect(redis.setJson).toHaveBeenCalledWith('charts:best:10', [], 900);
    });
  });

  describe('getTrending', () => {
    it('orders by playCount and caches for 5 minutes', async () => {
      redis.getJson.mockResolvedValue(null);
      prisma.song.findMany.mockResolvedValue([] as never);

      await service.getTrending(5);

      expect(prisma.song.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { playCount: 'desc' }, take: 5 }),
      );
      expect(redis.setJson).toHaveBeenCalledWith('charts:trending:5', [], 300);
    });
  });
});
