import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateArtistDto, UpdateArtistDto } from './dto/artist.dto';

@Injectable()
export class ArtistsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page: number, limit: number) {
    const [data, total] = await this.prisma.$transaction([
      this.prisma.artist.findMany({
        select: {
          id: true,
          stageName: true,
          bio: true,
          avatarKey: true,
          verified: true,
          _count: { select: { songs: true } },
        },
        orderBy: { stageName: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.artist.count(),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const artist = await this.prisma.artist.findUnique({
      where: { id },
      include: { albums: true, _count: { select: { songs: true } } },
    });
    if (!artist) throw new NotFoundException('Artist not found');
    return artist;
  }

  async findByUser(userId: string) {
    return this.prisma.artist.findUnique({
      where: { userId },
      include: { albums: true, _count: { select: { songs: true } } },
    });
  }

  async create(userId: string, dto: CreateArtistDto) {
    const existing = await this.prisma.artist.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('Artist profile already exists for this user');
    return this.prisma.artist.create({ data: { userId, ...dto } });
  }

  async update(id: string, userId: string, dto: UpdateArtistDto) {
    await this.assertOwner(id, userId);
    return this.prisma.artist.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.artist.delete({ where: { id } });
    return { message: 'Artist deleted' };
  }

  private async assertOwner(artistId: string, userId: string) {
    const artist = await this.prisma.artist.findUnique({ where: { id: artistId } });
    if (!artist) throw new NotFoundException('Artist not found');
    if (artist.userId !== userId) throw new NotFoundException('Artist not found');
    return artist;
  }
}
