import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateEventDto,
  UpdateEventDto,
  AddEventSongDto,
  ReorderSetlistDto,
} from './dto/event.dto';
import { EventsGateway } from '../../gateways/events.gateway';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: EventsGateway,
  ) {}

  async findAll(requestingUserId?: string) {
    let artistId: string | undefined;
    if (requestingUserId) {
      const artist = await this.prisma.artist.findUnique({ where: { userId: requestingUserId } });
      artistId = artist?.id;
    }

    return this.prisma.event.findMany({
      where: artistId ? { OR: [{ isPublic: true }, { artistId }] } : { isPublic: true },
      include: {
        artist: { select: { id: true, stageName: true } },
        _count: { select: { songs: true } },
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }

  async findOne(id: string, requestingUserId?: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        artist: { select: { id: true, stageName: true } },
        songs: {
          include: { song: { include: { artist: true, genre: true } } },
          orderBy: { position: 'asc' },
        },
        _count: { select: { songs: true } },
      },
    });
    if (!event) throw new NotFoundException('Event not found');

    if (!event.isPublic) {
      if (!requestingUserId) throw new ForbiddenException('This event is private');
      const artist = await this.prisma.artist.findUnique({ where: { userId: requestingUserId } });
      if (!artist || artist.id !== event.artistId)
        throw new ForbiddenException('This event is private');
    }

    return event;
  }

  async create(userId: string, dto: CreateEventDto) {
    const artist = await this.prisma.artist.findUnique({ where: { userId } });
    if (!artist) throw new BadRequestException('You must have an artist profile to create events');
    return this.prisma.event.create({
      data: { artistId: artist.id, ...dto, scheduledAt: new Date(dto.scheduledAt) },
    });
  }

  async update(id: string, userId: string, dto: UpdateEventDto) {
    await this.assertOwner(id, userId);
    const data: Record<string, unknown> = { ...dto };
    if (dto.scheduledAt) data.scheduledAt = new Date(dto.scheduledAt);
    return this.prisma.event.update({ where: { id }, data });
  }

  async remove(id: string, userId: string) {
    await this.assertOwner(id, userId);
    await this.prisma.event.delete({ where: { id } });
    return { message: 'Event deleted' };
  }

  async addSong(id: string, userId: string, dto: AddEventSongDto) {
    await this.assertOwner(id, userId);

    const existing = await this.prisma.eventSong.findUnique({
      where: { eventId_songId: { eventId: id, songId: dto.songId } },
    });
    if (existing) throw new ConflictException('Song already in setlist');

    const lastPosition = await this.prisma.eventSong.count({ where: { eventId: id } });
    const entry = await this.prisma.eventSong.create({
      data: { eventId: id, songId: dto.songId, position: lastPosition },
    });

    const updated = await this.findOne(id, userId);
    this.gateway.broadcastSetlistUpdate(id, updated.songs);

    return entry;
  }

  async removeSong(id: string, songId: string, userId: string) {
    await this.assertOwner(id, userId);
    await this.prisma.eventSong.deleteMany({ where: { eventId: id, songId } });

    const updated = await this.findOne(id, userId);
    this.gateway.broadcastSetlistUpdate(id, updated.songs);

    return { message: 'Song removed from setlist' };
  }

  async reorder(id: string, userId: string, dto: ReorderSetlistDto) {
    await this.assertOwner(id, userId);

    await this.prisma.$transaction(
      dto.orderedSongIds.map((songId, position) =>
        this.prisma.eventSong.updateMany({
          where: { eventId: id, songId },
          data: { position },
        }),
      ),
    );

    const updated = await this.findOne(id, userId);
    this.gateway.broadcastSetlistUpdate(id, updated.songs);

    return { message: 'Setlist reordered' };
  }

  private async assertOwner(eventId: string, userId: string): Promise<string> {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');
    const artist = await this.prisma.artist.findUnique({ where: { userId } });
    if (!artist || artist.id !== event.artistId) throw new ForbiddenException('Access denied');
    return artist.id;
  }
}
