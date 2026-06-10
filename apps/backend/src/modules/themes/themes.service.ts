import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateThemeDto, UpdateThemeDto } from './dto/theme.dto';

@Injectable()
export class ThemesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.theme.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const theme = await this.prisma.theme.findUnique({ where: { id } });
    if (!theme) throw new NotFoundException('Theme not found');
    return theme;
  }

  async findSongsByTheme(themeId: string, page: number, limit: number) {
    const [songs, total] = await this.prisma.$transaction([
      this.prisma.song.findMany({
        where: { themes: { some: { themeId } }, isPublished: true },
        include: { artist: true, genre: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.song.count({ where: { themes: { some: { themeId } }, isPublished: true } }),
    ]);
    return { data: songs, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  create(dto: CreateThemeDto) {
    return this.prisma.theme.create({ data: dto });
  }

  async update(id: string, dto: UpdateThemeDto) {
    await this.findOne(id);
    return this.prisma.theme.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.theme.delete({ where: { id } });
    return { message: 'Theme deleted' };
  }
}
