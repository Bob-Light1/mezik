import { NotFoundException } from '@nestjs/common';
import { ThemesService } from './themes.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('ThemesService', () => {
  let service: ThemesService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ThemesService(prisma);
  });

  it('lists themes alphabetically', async () => {
    prisma.theme.findMany.mockResolvedValue([{ id: 't1' }] as never);

    await expect(service.findAll()).resolves.toEqual([{ id: 't1' }]);
  });

  it('throws NotFound for a missing theme', async () => {
    prisma.theme.findUnique.mockResolvedValue(null);

    await expect(service.findOne('t1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns published songs for a theme with pagination meta', async () => {
    prisma.$transaction.mockResolvedValue([[{ id: 's1' }], 1] as never);

    const result = await service.findSongsByTheme('t1', 1, 20);

    expect(result.data).toEqual([{ id: 's1' }]);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 20, totalPages: 1 });
  });

  it('guards update behind an existence check', async () => {
    prisma.theme.findUnique.mockResolvedValue(null);

    await expect(service.update('t1', {} as never)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('creates, updates and deletes an existing theme', async () => {
    prisma.theme.create.mockResolvedValue({ id: 't1' } as never);
    await expect(service.create({ name: 'Love' } as never)).resolves.toEqual({ id: 't1' });

    prisma.theme.findUnique.mockResolvedValue({ id: 't1' } as never);
    prisma.theme.update.mockResolvedValue({ id: 't1', name: 'Loss' } as never);
    await expect(service.update('t1', { name: 'Loss' } as never)).resolves.toEqual({
      id: 't1',
      name: 'Loss',
    });

    await expect(service.remove('t1')).resolves.toEqual({ message: 'Theme deleted' });
  });
});
