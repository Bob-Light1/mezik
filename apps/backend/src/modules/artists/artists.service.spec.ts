import { NotFoundException, ConflictException } from '@nestjs/common';
import { ArtistsService } from './artists.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('ArtistsService', () => {
  let service: ArtistsService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ArtistsService(prisma);
  });

  describe('findAll', () => {
    it('returns a paginated list with meta', async () => {
      prisma.$transaction.mockResolvedValue([[{ id: 'a1' }], 1] as never);

      const result = await service.findAll(1, 20);

      expect(result.data).toEqual([{ id: 'a1' }]);
      expect(result.meta).toEqual({ total: 1, page: 1, limit: 20, totalPages: 1 });
    });
  });

  describe('findOne', () => {
    it('throws NotFound when missing', async () => {
      prisma.artist.findUnique.mockResolvedValue(null);

      await expect(service.findOne('a1')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('create', () => {
    it('rejects a second profile for the same user', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);

      await expect(service.create('u1', {} as never)).rejects.toBeInstanceOf(ConflictException);
    });

    it('creates a profile when none exists', async () => {
      prisma.artist.findUnique.mockResolvedValue(null);
      prisma.artist.create.mockResolvedValue({ id: 'a1' } as never);

      await service.create('u1', { stageName: 'DJ' } as never);

      expect(prisma.artist.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ userId: 'u1' }) }),
      );
    });
  });

  describe('update', () => {
    it('hides another user’s artist behind NotFound', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1', userId: 'owner' } as never);

      await expect(service.update('a1', 'intruder', {} as never)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('updates when the caller owns the profile', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1', userId: 'u1' } as never);
      prisma.artist.update.mockResolvedValue({ id: 'a1', bio: 'new' } as never);

      await expect(service.update('a1', 'u1', { bio: 'new' } as never)).resolves.toEqual({
        id: 'a1',
        bio: 'new',
      });
    });
  });

  describe('findByUser / remove', () => {
    it('looks an artist up by user id', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);

      await expect(service.findByUser('u1')).resolves.toEqual({ id: 'a1' });
    });

    it('deletes after confirming existence', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);

      await expect(service.remove('a1')).resolves.toEqual({ message: 'Artist deleted' });
      expect(prisma.artist.delete).toHaveBeenCalledWith({ where: { id: 'a1' } });
    });
  });
});
