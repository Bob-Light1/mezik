import { NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PlaylistsService } from './playlists.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('PlaylistsService', () => {
  let service: PlaylistsService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new PlaylistsService(prisma);
  });

  describe('findOne', () => {
    it('throws NotFound when the playlist is missing', async () => {
      prisma.playlist.findUnique.mockResolvedValue(null);

      await expect(service.findOne('p1', 'u1')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('hides a private playlist from a non-owner', async () => {
      prisma.playlist.findUnique.mockResolvedValue({
        id: 'p1',
        userId: 'owner',
        isPublic: false,
      } as never);

      await expect(service.findOne('p1', 'intruder')).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('returns a public playlist to any user', async () => {
      const playlist = { id: 'p1', userId: 'owner', isPublic: true } as never;
      prisma.playlist.findUnique.mockResolvedValue(playlist);

      await expect(service.findOne('p1', 'anyone')).resolves.toBe(playlist);
    });
  });

  describe('addSong', () => {
    it('rejects a song already present in the playlist', async () => {
      prisma.playlist.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' } as never); // assertOwner
      prisma.playlistSong.findUnique.mockResolvedValue({ id: 'ps1' } as never);

      await expect(service.addSong('p1', 'u1', { songId: 's1' })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('appends the song at the next free position', async () => {
      prisma.playlist.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' } as never);
      prisma.playlistSong.findUnique.mockResolvedValue(null);
      prisma.playlistSong.count.mockResolvedValue(3);
      prisma.playlistSong.create.mockResolvedValue({ id: 'ps2', position: 3 } as never);

      await service.addSong('p1', 'u1', { songId: 's1' });

      expect(prisma.playlistSong.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { playlistId: 'p1', songId: 's1', position: 3 },
        }),
      );
    });
  });

  describe('assertOwner (via update)', () => {
    it('forbids mutations from a non-owner', async () => {
      prisma.playlist.findUnique.mockResolvedValue({ id: 'p1', userId: 'owner' } as never);

      await expect(service.update('p1', 'intruder', { name: 'X' })).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(prisma.playlist.update).not.toHaveBeenCalled();
    });
  });

  describe('reorder', () => {
    it('batches position updates inside a single transaction', async () => {
      prisma.playlist.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' } as never);
      prisma.$transaction.mockResolvedValue([] as never);

      const result = await service.reorder('p1', 'u1', { orderedSongIds: ['s1', 's2', 's3'] });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ message: 'Playlist reordered' });
    });
  });

  describe('findAllByUser', () => {
    it('lists the user’s playlists with song counts', async () => {
      prisma.playlist.findMany.mockResolvedValue([{ id: 'p1' }] as never);

      await expect(service.findAllByUser('u1')).resolves.toEqual([{ id: 'p1' }]);
      expect(prisma.playlist.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'u1' } }),
      );
    });
  });

  describe('create', () => {
    it('creates a playlist owned by the caller', async () => {
      prisma.playlist.create.mockResolvedValue({ id: 'p1' } as never);

      await service.create('u1', { name: 'Chill', isPublic: false });

      expect(prisma.playlist.create).toHaveBeenCalledWith({
        data: { userId: 'u1', name: 'Chill', isPublic: false },
      });
    });
  });

  describe('removeSong', () => {
    it('removes a song after verifying ownership', async () => {
      prisma.playlist.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' } as never);

      const result = await service.removeSong('p1', 's1', 'u1');

      expect(prisma.playlistSong.deleteMany).toHaveBeenCalledWith({
        where: { playlistId: 'p1', songId: 's1' },
      });
      expect(result).toEqual({ message: 'Song removed from playlist' });
    });
  });
});
