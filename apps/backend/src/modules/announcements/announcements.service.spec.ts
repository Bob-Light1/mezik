import { NotFoundException } from '@nestjs/common';
import { AnnouncementsService } from './announcements.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';
import { createRedisMock, MockRedis } from '../../test/redis.mock';

describe('AnnouncementsService', () => {
  let service: AnnouncementsService;
  let prisma: MockPrisma;
  let redis: MockRedis;
  let gateway: { broadcastAnnouncementNew: jest.Mock; broadcastSetlistUpdate: jest.Mock };

  beforeEach(() => {
    prisma = createPrismaMock();
    redis = createRedisMock();
    gateway = { broadcastAnnouncementNew: jest.fn(), broadcastSetlistUpdate: jest.fn() };
    service = new AnnouncementsService(prisma, redis, gateway as never);
  });

  describe('findPublished', () => {
    it('serves from cache when warm', async () => {
      const cached = [{ id: 'an1' }];
      redis.getJson.mockResolvedValue(cached);

      await expect(service.findPublished()).resolves.toBe(cached);
      expect(prisma.announcement.findMany).not.toHaveBeenCalled();
    });

    it('queries published announcements and caches them on a miss', async () => {
      redis.getJson.mockResolvedValue(null);
      const rows = [{ id: 'an1' }];
      prisma.announcement.findMany.mockResolvedValue(rows as never);

      await service.findPublished();

      expect(redis.setJson).toHaveBeenCalledWith('announcements:published', rows, 120);
    });
  });

  describe('create', () => {
    it('broadcasts and invalidates the cache when published', async () => {
      prisma.announcement.create.mockResolvedValue({ id: 'an1', isPublished: true } as never);

      await service.create({ title: 'Hi', isPublished: true } as never);

      expect(redis.del).toHaveBeenCalledWith('announcements:published');
      expect(gateway.broadcastAnnouncementNew).toHaveBeenCalled();
    });

    it('does not broadcast a draft', async () => {
      prisma.announcement.create.mockResolvedValue({ id: 'an1', isPublished: false } as never);

      await service.create({ title: 'Draft', isPublished: false } as never);

      expect(gateway.broadcastAnnouncementNew).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('throws NotFound when missing', async () => {
      prisma.announcement.findUnique.mockResolvedValue(null);

      await expect(service.findOne('an1')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('returns every announcement, newest first', async () => {
      prisma.announcement.findMany.mockResolvedValue([{ id: 'an1' }] as never);

      await expect(service.findAll()).resolves.toEqual([{ id: 'an1' }]);
    });
  });

  describe('update / remove', () => {
    it('updates, invalidates the cache and broadcasts when published', async () => {
      prisma.announcement.findUnique.mockResolvedValue({ id: 'an1' } as never);
      prisma.announcement.update.mockResolvedValue({ id: 'an1', isPublished: true } as never);

      await service.update('an1', { title: 'Edit' } as never);

      expect(redis.del).toHaveBeenCalledWith('announcements:published');
      expect(gateway.broadcastAnnouncementNew).toHaveBeenCalled();
    });

    it('deletes and invalidates the cache', async () => {
      prisma.announcement.findUnique.mockResolvedValue({ id: 'an1' } as never);

      await expect(service.remove('an1')).resolves.toEqual({ message: 'Announcement deleted' });
      expect(redis.del).toHaveBeenCalledWith('announcements:published');
    });
  });
});
