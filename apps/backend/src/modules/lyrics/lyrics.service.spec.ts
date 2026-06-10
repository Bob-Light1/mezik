import { NotFoundException, ConflictException } from '@nestjs/common';
import { LyricsService } from './lyrics.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';
import { createRedisMock, MockRedis } from '../../test/redis.mock';
import { JOBS } from '../../common/constants/queues';

describe('LyricsService', () => {
  let service: LyricsService;
  let prisma: MockPrisma;
  let redis: MockRedis;
  let queue: { add: jest.Mock };

  beforeEach(() => {
    prisma = createPrismaMock();
    redis = createRedisMock();
    queue = { add: jest.fn().mockResolvedValue(undefined) };
    service = new LyricsService(prisma, redis, queue as never);
  });

  describe('findBySong', () => {
    it('returns cached lyrics without hitting the database', async () => {
      const cached = [{ id: 'l1' }];
      redis.getJson.mockResolvedValue(cached);

      await expect(service.findBySong('s1')).resolves.toBe(cached);
      expect(prisma.lyrics.findMany).not.toHaveBeenCalled();
    });

    it('queries and caches on a miss', async () => {
      redis.getJson.mockResolvedValue(null);
      const rows = [{ id: 'l1' }];
      prisma.lyrics.findMany.mockResolvedValue(rows as never);

      await service.findBySong('s1', 'en');

      expect(redis.setJson).toHaveBeenCalledWith('lyrics:s1:en', rows, 86400);
    });
  });

  describe('getTranslation', () => {
    it('throws NotFound when the translation does not exist', async () => {
      redis.getJson.mockResolvedValue(null);
      prisma.lyricsTranslation.findUnique.mockResolvedValue(null);

      await expect(service.getTranslation('l1', 'fr')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('caches a completed translation but not a pending one', async () => {
      redis.getJson.mockResolvedValue(null);
      prisma.lyricsTranslation.findUnique.mockResolvedValueOnce({
        id: 't1',
        status: 'DONE',
      } as never);

      await service.getTranslation('l1', 'fr');
      expect(redis.setJson).toHaveBeenCalledWith('translation:l1:fr', expect.anything(), 604800);

      redis.setJson.mockClear();
      redis.getJson.mockResolvedValue(null);
      prisma.lyricsTranslation.findUnique.mockResolvedValueOnce({
        id: 't1',
        status: 'PENDING',
      } as never);

      await service.getTranslation('l1', 'fr');
      expect(redis.setJson).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('rejects duplicate lyrics for the same language', async () => {
      prisma.lyrics.findUnique.mockResolvedValue({ id: 'l1' } as never);

      await expect(service.create({ songId: 's1', lang: 'en' } as never)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('update', () => {
    it('throws NotFound for missing lyrics', async () => {
      prisma.lyrics.findUnique.mockResolvedValue(null);

      await expect(service.update('l1', {} as never)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('updates and invalidates both cache keys', async () => {
      prisma.lyrics.findUnique.mockResolvedValue({ id: 'l1', songId: 's1', lang: 'en' } as never);
      prisma.lyrics.update.mockResolvedValue({ id: 'l1' } as never);

      await service.update('l1', { content: 'x' } as never);

      expect(redis.del).toHaveBeenCalledWith('lyrics:s1:en', 'lyrics:s1:all');
    });
  });

  describe('requestTranslation', () => {
    it('upserts a pending record and enqueues the translation job', async () => {
      prisma.lyrics.findUnique.mockResolvedValue({ id: 'l1' } as never);

      const result = await service.requestTranslation('l1', { targetLang: 'fr' } as never, 'u1');

      expect(prisma.lyricsTranslation.upsert).toHaveBeenCalled();
      expect(queue.add).toHaveBeenCalledWith(
        JOBS.TRANSLATE_LYRICS,
        expect.objectContaining({ lyricsId: 'l1', targetLang: 'fr', userId: 'u1' }),
      );
      expect(result).toEqual({ message: 'Translation queued', status: 'PENDING' });
    });

    it('throws NotFound when lyrics are missing', async () => {
      prisma.lyrics.findUnique.mockResolvedValue(null);

      await expect(
        service.requestTranslation('l1', { targetLang: 'fr' } as never, 'u1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
