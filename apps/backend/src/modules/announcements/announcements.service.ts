import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { EventsGateway } from '../../gateways/events.gateway';
import { CreateAnnouncementDto, UpdateAnnouncementDto } from './dto/announcement.dto';

@Injectable()
export class AnnouncementsService {
  private readonly CACHE_KEY = 'announcements:published';
  private readonly CACHE_TTL = 120; // 2 minutes

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gateway: EventsGateway,
  ) {}

  async findPublished() {
    const cached = await this.redis.getJson<unknown[]>(this.CACHE_KEY);
    if (cached) return cached;

    const data = await this.prisma.announcement.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
    });

    await this.redis.setJson(this.CACHE_KEY, data, this.CACHE_TTL);
    return data;
  }

  async findAll() {
    return this.prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const announcement = await this.prisma.announcement.findUnique({ where: { id } });
    if (!announcement) throw new NotFoundException('Announcement not found');
    return announcement;
  }

  async create(dto: CreateAnnouncementDto) {
    const announcement = await this.prisma.announcement.create({ data: dto });
    if (dto.isPublished) {
      await this.invalidateCache();
      this.gateway.broadcastAnnouncementNew(announcement);
    }
    return announcement;
  }

  async update(id: string, dto: UpdateAnnouncementDto) {
    await this.findOne(id);
    const updated = await this.prisma.announcement.update({ where: { id }, data: dto });
    await this.invalidateCache();
    if (updated.isPublished) {
      this.gateway.broadcastAnnouncementNew(updated);
    }
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.announcement.delete({ where: { id } });
    await this.invalidateCache();
    return { message: 'Announcement deleted' };
  }

  private async invalidateCache() {
    await this.redis.del(this.CACHE_KEY);
  }
}
