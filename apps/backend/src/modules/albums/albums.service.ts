import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAlbumDto, UpdateAlbumDto } from './dto/album.dto';

@Injectable()
export class AlbumsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page: number, limit: number) {
    const [data, total] = await this.prisma.$transaction([
      this.prisma.album.findMany({
        include: { artist: true, _count: { select: { songs: true } } },
        orderBy: { releaseYear: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.album.count(),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const album = await this.prisma.album.findUnique({
      where: { id },
      include: { artist: true, songs: { include: { genre: true } } },
    });
    if (!album) throw new NotFoundException('Album not found');
    return album;
  }

  async create(dto: CreateAlbumDto) {
    return this.prisma.album.create({ data: dto, include: { artist: true } });
  }

  async update(id: string, dto: UpdateAlbumDto) {
    await this.findOne(id);
    return this.prisma.album.update({ where: { id }, data: dto, include: { artist: true } });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.album.delete({ where: { id } });
    return { message: 'Album deleted' };
  }
}
