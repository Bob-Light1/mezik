import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new UsersService(prisma);
  });

  describe('findById', () => {
    it('returns the projected user when found', async () => {
      const user = { id: 'u1', email: 'a@b.c' } as never;
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(service.findById('u1')).resolves.toBe(user);
      expect(prisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'u1' } }),
      );
    });

    it('throws NotFoundException when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findById('missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('forwards the dto to prisma.user.update', async () => {
      const updated = { id: 'u1', displayName: 'New' } as never;
      prisma.user.update.mockResolvedValue(updated);

      await expect(service.update('u1', { displayName: 'New' })).resolves.toBe(updated);
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'u1' }, data: { displayName: 'New' } }),
      );
    });
  });

  describe('delete', () => {
    it('deletes the account and returns a confirmation message', async () => {
      prisma.user.delete.mockResolvedValue({} as never);

      await expect(service.delete('u1')).resolves.toEqual({ message: 'Account deleted' });
      expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
    });
  });

  describe('getLikedSongs', () => {
    it('unwraps liked songs and computes pagination meta', async () => {
      const songs = [{ id: 's1' }, { id: 's2' }];
      // $transaction returns [likes, total]; each like wraps a song.
      prisma.$transaction.mockResolvedValue([songs.map((song) => ({ song })), 2] as never);

      const result = await service.getLikedSongs('u1', 1, 20);

      expect(result.data).toEqual(songs);
      expect(result.meta).toEqual({ total: 2, page: 1, limit: 20, totalPages: 1 });
    });

    it('rounds totalPages up for partial last pages', async () => {
      prisma.$transaction.mockResolvedValue([[], 25] as never);

      const result = await service.getLikedSongs('u1', 2, 10);

      expect(result.meta.totalPages).toBe(3);
    });
  });
});
