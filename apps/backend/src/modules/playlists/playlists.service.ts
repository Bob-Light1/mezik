import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreatePlaylistDto,
  UpdatePlaylistDto,
  AddSongDto,
  ReorderPlaylistDto,
} from './dto/playlist.dto';

@Injectable()
export class PlaylistsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByUser(userId: string) {
    return this.prisma.playlist.findMany({
      where: { userId },
      include: { _count: { select: { songs: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, requestingUserId: string) {
    const playlist = await this.prisma.playlist.findUnique({
      where: { id },
      include: {
        songs: {
          include: { song: { include: { artist: true, genre: true } } },
          orderBy: { position: 'asc' },
        },
        _count: { select: { songs: true } },
      },
    });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (!playlist.isPublic && playlist.userId !== requestingUserId) {
      throw new ForbiddenException('This playlist is private');
    }
    return playlist;
  }

  async create(userId: string, dto: CreatePlaylistDto) {
    return this.prisma.playlist.create({
      data: { userId, ...dto },
    });
  }

  async update(id: string, userId: string, dto: UpdatePlaylistDto) {
    await this.assertOwner(id, userId);
    return this.prisma.playlist.update({ where: { id }, data: dto });
  }

  async remove(id: string, userId: string) {
    await this.assertOwner(id, userId);
    await this.prisma.playlist.delete({ where: { id } });
    return { message: 'Playlist deleted' };
  }

  async addSong(id: string, userId: string, dto: AddSongDto) {
    await this.assertOwner(id, userId);

    const existing = await this.prisma.playlistSong.findUnique({
      where: { playlistId_songId: { playlistId: id, songId: dto.songId } },
    });
    if (existing) throw new ConflictException('Song already in playlist');

    const lastPosition = await this.prisma.playlistSong.count({ where: { playlistId: id } });
    return this.prisma.playlistSong.create({
      data: { playlistId: id, songId: dto.songId, position: lastPosition },
    });
  }

  async removeSong(id: string, songId: string, userId: string) {
    await this.assertOwner(id, userId);
    await this.prisma.playlistSong.deleteMany({
      where: { playlistId: id, songId },
    });
    return { message: 'Song removed from playlist' };
  }

  /**
   * Batch-updates song positions inside a single transaction to avoid partial writes.
   */
  async reorder(id: string, userId: string, dto: ReorderPlaylistDto) {
    await this.assertOwner(id, userId);

    await this.prisma.$transaction(
      dto.orderedSongIds.map((songId, position) =>
        this.prisma.playlistSong.updateMany({
          where: { playlistId: id, songId },
          data: { position },
        }),
      ),
    );
    return { message: 'Playlist reordered' };
  }

  private async assertOwner(playlistId: string, userId: string) {
    const playlist = await this.prisma.playlist.findUnique({ where: { id: playlistId } });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.userId !== userId) throw new ForbiddenException('Access denied');
  }
}
