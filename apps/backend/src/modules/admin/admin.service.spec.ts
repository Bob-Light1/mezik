import { AdminService } from './admin.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('AdminService', () => {
  let service: AdminService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new AdminService(prisma);
  });

  describe('getDashboardStats', () => {
    it('aggregates platform-wide counters', async () => {
      // user.count is called twice: total users, then new-users-last-30d.
      prisma.user.count.mockResolvedValueOnce(100).mockResolvedValueOnce(7);
      prisma.artist.count.mockResolvedValue(12);
      prisma.song.count.mockResolvedValue(340);
      prisma.donation.aggregate.mockResolvedValue({ _sum: { amount: 4500 } } as never);
      prisma.song.findMany.mockResolvedValue([{ id: 's1' }] as never);

      const stats = await service.getDashboardStats();

      expect(stats).toMatchObject({
        users: { total: 100, newLast30d: 7 },
        artists: { total: 12 },
        songs: { total: 340 },
        donations: { totalAmountCents: 4500 },
        topSongs: [{ id: 's1' }],
      });
    });

    it('defaults the donation sum to 0 when there are none', async () => {
      prisma.user.count.mockResolvedValue(0);
      prisma.artist.count.mockResolvedValue(0);
      prisma.song.count.mockResolvedValue(0);
      prisma.donation.aggregate.mockResolvedValue({ _sum: { amount: null } } as never);
      prisma.song.findMany.mockResolvedValue([] as never);

      const stats = await service.getDashboardStats();

      expect(stats.donations.totalAmountCents).toBe(0);
    });
  });

  describe('banUser / unbanUser', () => {
    it('sets isBanned true / false', async () => {
      prisma.user.update.mockResolvedValue({ id: 'u1' } as never);

      await service.banUser('u1');
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'u1' }, data: { isBanned: true } }),
      );

      await service.unbanUser('u1');
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'u1' }, data: { isBanned: false } }),
      );
    });
  });

  describe('getAuditLogs', () => {
    it('returns paginated logs with meta', async () => {
      prisma.auditLog.findMany.mockResolvedValue([{ id: 'log1' }] as never);
      prisma.auditLog.count.mockResolvedValue(1);

      const result = await service.getAuditLogs(1, 20);

      expect(result.data).toEqual([{ id: 'log1' }]);
      expect(result.meta).toEqual({ total: 1, page: 1, limit: 20, totalPages: 1 });
    });
  });
});
