import { NotFoundException } from '@nestjs/common';
import { AlbumsService } from './albums.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('AlbumsService', () => {
  let service: AlbumsService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new AlbumsService(prisma);
  });

  it('paginates findAll', async () => {
    prisma.$transaction.mockResolvedValue([[{ id: 'al1' }], 1] as never);

    const result = await service.findAll(1, 10);

    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });

  it('throws NotFound for a missing album', async () => {
    prisma.album.findUnique.mockResolvedValue(null);

    await expect(service.findOne('al1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('guards update behind an existence check', async () => {
    prisma.album.findUnique.mockResolvedValue(null);

    await expect(service.update('al1', {} as never)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.album.update).not.toHaveBeenCalled();
  });

  it('deletes after confirming existence', async () => {
    prisma.album.findUnique.mockResolvedValue({ id: 'al1' } as never);

    await expect(service.remove('al1')).resolves.toEqual({ message: 'Album deleted' });
    expect(prisma.album.delete).toHaveBeenCalledWith({ where: { id: 'al1' } });
  });
});
