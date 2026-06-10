import { NotFoundException } from '@nestjs/common';
import { GenresService } from './genres.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('GenresService', () => {
  let service: GenresService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new GenresService(prisma);
  });

  it('lists genres alphabetically', async () => {
    prisma.genre.findMany.mockResolvedValue([{ id: 'g1' }] as never);

    await expect(service.findAll()).resolves.toEqual([{ id: 'g1' }]);
    expect(prisma.genre.findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
  });

  it('throws NotFound for a missing genre', async () => {
    prisma.genre.findUnique.mockResolvedValue(null);

    await expect(service.findOne('g1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('creates a genre', async () => {
    prisma.genre.create.mockResolvedValue({ id: 'g1' } as never);

    await expect(service.create({ name: 'Jazz' } as never)).resolves.toEqual({ id: 'g1' });
  });

  it('guards remove behind an existence check', async () => {
    prisma.genre.findUnique.mockResolvedValue(null);

    await expect(service.remove('g1')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.genre.delete).not.toHaveBeenCalled();
  });

  it('returns an existing genre', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'g1' } as never);

    await expect(service.findOne('g1')).resolves.toEqual({ id: 'g1' });
  });

  it('updates and deletes an existing genre', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'g1' } as never);
    prisma.genre.update.mockResolvedValue({ id: 'g1', name: 'Soul' } as never);

    await expect(service.update('g1', { name: 'Soul' } as never)).resolves.toEqual({
      id: 'g1',
      name: 'Soul',
    });

    await expect(service.remove('g1')).resolves.toEqual({ message: 'Genre deleted' });
    expect(prisma.genre.delete).toHaveBeenCalledWith({ where: { id: 'g1' } });
  });
});
