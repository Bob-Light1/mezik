import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DonationStatus, Prisma } from '@prisma/client';

// Never expose passwordHash or twoFASecret in API responses.
const USER_SAFE_SELECT = {
  id: true,
  email: true,
  username: true,
  displayName: true,
  role: true,
  isEmailVerified: true,
  isBanned: true,
  isTwoFAEnabled: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardStats() {
    const [totalUsers, totalArtists, totalSongs, totalDonationsResult, topSongs, newUsersLast30d] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.artist.count(),
        this.prisma.song.count(),
        this.prisma.donation.aggregate({
          where: { status: DonationStatus.COMPLETED },
          _sum: { amount: true },
        }),
        this.prisma.song.findMany({
          select: {
            id: true,
            title: true,
            playCount: true,
            likeCount: true,
            artist: { select: { stageName: true } },
          },
          orderBy: { playCount: 'desc' },
          take: 10,
        }),
        this.prisma.user.count({
          where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        }),
      ]);

    return {
      users: { total: totalUsers, newLast30d: newUsersLast30d },
      artists: { total: totalArtists },
      songs: { total: totalSongs },
      donations: { totalAmountCents: totalDonationsResult._sum.amount ?? 0 },
      topSongs,
    };
  }

  async getAuditLogs(page: number, limit: number, userId?: string) {
    const where = userId ? { userId } : {};
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: { user: { select: { id: true, username: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getUserList(page: number, limit: number) {
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          isEmailVerified: true,
          isTwoFAEnabled: true,
          createdAt: true,
          artist: { select: { id: true, stageName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
      }),
      this.prisma.user.count(),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async banUser(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { isBanned: true },
      select: USER_SAFE_SELECT,
    });
  }

  async unbanUser(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { isBanned: false },
      select: USER_SAFE_SELECT,
    });
  }
}
