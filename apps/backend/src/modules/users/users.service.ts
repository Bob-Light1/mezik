import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateUserDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        role: true,
        locale: true,
        isEmailVerified: true,
        isBanned: true,
        isTwoFAEnabled: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        role: true,
        locale: true,
        isEmailVerified: true,
        isTwoFAEnabled: true,
        updatedAt: true,
      },
    });
  }

  async delete(id: string) {
    await this.prisma.user.delete({ where: { id } });
    return { message: 'Account deleted' };
  }

  async getLikedSongs(userId: string, page: number, limit: number) {
    const [likes, total] = await this.prisma.$transaction([
      this.prisma.like.findMany({
        where: { userId },
        include: { song: { include: { artist: true, genre: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.like.count({ where: { userId } }),
    ]);
    return {
      data: likes.map((l) => l.song),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }
}
