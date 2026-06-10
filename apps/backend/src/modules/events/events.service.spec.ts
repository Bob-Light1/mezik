import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: MockPrisma;
  let gateway: { broadcastSetlistUpdate: jest.Mock; broadcastAnnouncementNew: jest.Mock };

  beforeEach(() => {
    prisma = createPrismaMock();
    gateway = { broadcastSetlistUpdate: jest.fn(), broadcastAnnouncementNew: jest.fn() };
    service = new EventsService(prisma, gateway as never);
  });

  describe('findOne', () => {
    it('throws NotFound for a missing event', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      await expect(service.findOne('e1')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('hides a private event from anonymous callers', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'e1', isPublic: false } as never);

      await expect(service.findOne('e1')).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('returns a public event', async () => {
      const event = { id: 'e1', isPublic: true, songs: [] };
      prisma.event.findUnique.mockResolvedValue(event as never);

      await expect(service.findOne('e1')).resolves.toBe(event);
    });
  });

  describe('create', () => {
    it('requires an artist profile', async () => {
      prisma.artist.findUnique.mockResolvedValue(null);

      await expect(
        service.create('u1', { title: 'Gig', scheduledAt: '2026-07-01' } as never),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('creates the event under the caller artist with a parsed date', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);
      prisma.event.create.mockResolvedValue({ id: 'e1' } as never);

      await service.create('u1', { title: 'Gig', scheduledAt: '2026-07-01' } as never);

      expect(prisma.event.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ artistId: 'a1', scheduledAt: expect.any(Date) }),
        }),
      );
    });
  });

  describe('addSong', () => {
    it('rejects a song already in the setlist', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'e1', artistId: 'a1' } as never);
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);
      prisma.eventSong.findUnique.mockResolvedValue({ id: 'es1' } as never);

      await expect(service.addSong('e1', 'u1', { songId: 's1' })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('appends the song and broadcasts the updated setlist', async () => {
      prisma.event.findUnique.mockResolvedValue({
        id: 'e1',
        artistId: 'a1',
        isPublic: true,
        songs: [{ id: 'es1' }],
      } as never);
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);
      prisma.eventSong.findUnique.mockResolvedValue(null);
      prisma.eventSong.count.mockResolvedValue(0);
      prisma.eventSong.create.mockResolvedValue({ id: 'es1', position: 0 } as never);

      await service.addSong('e1', 'u1', { songId: 's1' });

      expect(gateway.broadcastSetlistUpdate).toHaveBeenCalledWith('e1', [{ id: 'es1' }]);
    });
  });

  describe('assertOwner (via update)', () => {
    it('forbids a caller whose artist does not own the event', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'e1', artistId: 'a1' } as never);
      prisma.artist.findUnique.mockResolvedValue({ id: 'other' } as never);

      await expect(service.update('e1', 'u1', {} as never)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  describe('reorder', () => {
    it('batches positions in a transaction and broadcasts', async () => {
      prisma.event.findUnique.mockResolvedValue({
        id: 'e1',
        artistId: 'a1',
        isPublic: true,
        songs: [],
      } as never);
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);
      prisma.$transaction.mockResolvedValue([] as never);

      const result = await service.reorder('e1', 'u1', { orderedSongIds: ['s1', 's2'] });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(gateway.broadcastSetlistUpdate).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Setlist reordered' });
    });
  });

  describe('findAll', () => {
    it('lists only public events for anonymous callers', async () => {
      prisma.event.findMany.mockResolvedValue([{ id: 'e1' }] as never);

      await service.findAll();

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { isPublic: true } }),
      );
    });

    it('also includes the caller’s own events when authenticated', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);
      prisma.event.findMany.mockResolvedValue([] as never);

      await service.findAll('u1');

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { OR: [{ isPublic: true }, { artistId: 'a1' }] } }),
      );
    });
  });

  describe('removeSong', () => {
    it('removes the song and broadcasts the new setlist', async () => {
      prisma.event.findUnique.mockResolvedValue({
        id: 'e1',
        artistId: 'a1',
        isPublic: true,
        songs: [],
      } as never);
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);

      const result = await service.removeSong('e1', 's1', 'u1');

      expect(prisma.eventSong.deleteMany).toHaveBeenCalledWith({
        where: { eventId: 'e1', songId: 's1' },
      });
      expect(gateway.broadcastSetlistUpdate).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Song removed from setlist' });
    });
  });
});
