import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { SongsService } from './songs.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';
import { createRedisMock, MockRedis } from '../../test/redis.mock';

describe('SongsService', () => {
  let service: SongsService;
  let prisma: MockPrisma;
  let redis: MockRedis;
  let r2: {
    getPresignedUrl: jest.Mock;
    getObjectText: jest.Mock;
    deleteObject: jest.Mock;
  };
  let jwt: { signAsync: jest.Mock; verify: jest.Mock };
  let config: { get: jest.Mock };
  let analyticsQueue: { add: jest.Mock };

  beforeEach(() => {
    prisma = createPrismaMock();
    redis = createRedisMock();
    r2 = {
      getPresignedUrl: jest.fn().mockResolvedValue('https://r2/signed'),
      getObjectText: jest.fn(),
      deleteObject: jest.fn().mockResolvedValue(undefined),
    };
    jwt = { signAsync: jest.fn().mockResolvedValue('stream.token'), verify: jest.fn() };
    config = { get: jest.fn().mockReturnValue('http://localhost:3001') };
    analyticsQueue = { add: jest.fn().mockResolvedValue(undefined) };
    service = new SongsService(
      prisma,
      redis,
      r2 as never,
      jwt as never,
      config as never,
      analyticsQueue as never,
    );
  });

  describe('findOne', () => {
    it('returns the cached song without querying the database', async () => {
      const cached = { id: 's1', title: 'Cached' };
      redis.getJson.mockResolvedValue(cached);

      await expect(service.findOne('s1')).resolves.toBe(cached);
      expect(prisma.song.findUnique).not.toHaveBeenCalled();
    });

    it('queries and caches on a miss', async () => {
      redis.getJson.mockResolvedValue(null);
      const song = { id: 's1', title: 'Fresh' };
      prisma.song.findUnique.mockResolvedValue(song as never);

      await expect(service.findOne('s1')).resolves.toBe(song);
      expect(redis.setJson).toHaveBeenCalledWith('song:s1:metadata', song, 3600);
    });

    it('throws NotFound when the song is missing', async () => {
      redis.getJson.mockResolvedValue(null);
      prisma.song.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('forbids a non-admin who does not own the artist', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1', artistId: 'a1' } as never);
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1', userId: 'someone-else' } as never);

      await expect(
        service.update('s1', { title: 'X' } as never, 'intruder', false),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('lets an admin update and invalidates the cache', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1', artistId: 'a1' } as never);
      prisma.song.update.mockResolvedValue({ id: 's1', title: 'New' } as never);

      await service.update('s1', { title: 'New' } as never, 'admin', true);

      expect(prisma.artist.findUnique).not.toHaveBeenCalled();
      expect(redis.del).toHaveBeenCalledWith('song:s1:metadata');
    });
  });

  describe('remove', () => {
    it('deletes media from R2, the record, and the cache', async () => {
      prisma.song.findUnique.mockResolvedValue({
        id: 's1',
        audioKey: 'a',
        coverKey: 'c',
        hlsKey: 'h',
        previewKey: 'p',
      } as never);

      await service.remove('s1');

      expect(r2.deleteObject).toHaveBeenCalledTimes(4);
      expect(prisma.song.delete).toHaveBeenCalledWith({ where: { id: 's1' } });
      expect(redis.del).toHaveBeenCalledWith('song:s1:metadata');
    });
  });

  describe('getStreamUrl', () => {
    it('returns a preview URL for anonymous listeners', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1', previewKey: 'preview.mp3' } as never);

      const result = await service.getStreamUrl('s1');

      expect(result).toMatchObject({ type: 'preview', url: 'https://r2/signed' });
      expect(analyticsQueue.add).not.toHaveBeenCalled();
    });

    it('rejects anonymous listeners when no preview exists', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1', previewKey: null } as never);

      await expect(service.getStreamUrl('s1')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns an HLS manifest URL and enqueues a play count for authed listeners', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1', hlsKey: 'songs/s1/hls' } as never);

      const result = await service.getStreamUrl('s1', 'u1');

      expect(result.type).toBe('hls');
      expect(result.url).toContain('/api/v1/songs/s1/hls/master.m3u8?st=');
      expect(analyticsQueue.add).toHaveBeenCalled();
    });

    it('falls back to the original file when not yet transcoded', async () => {
      prisma.song.findUnique.mockResolvedValue({
        id: 's1',
        hlsKey: null,
        audioKey: 'raw.wav',
      } as never);

      const result = await service.getStreamUrl('s1', 'u1');

      expect(result.type).toBe('file');
      expect(analyticsQueue.add).toHaveBeenCalled();
    });
  });

  describe('likeSong', () => {
    it('creates a like and increments the counter when not yet liked', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1' } as never);
      prisma.like.findUnique.mockResolvedValue(null);
      prisma.$transaction.mockResolvedValue([] as never);

      await expect(service.likeSong('s1', 'u1')).resolves.toEqual({ liked: true });
      expect(redis.del).toHaveBeenCalledWith('song:s1:metadata');
    });

    it('removes an existing like and decrements the counter', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1' } as never);
      prisma.like.findUnique.mockResolvedValue({ id: 'like1' } as never);
      prisma.$transaction.mockResolvedValue([] as never);

      await expect(service.likeSong('s1', 'u1')).resolves.toEqual({ liked: false });
    });
  });

  describe('getDownloadUrl', () => {
    it('returns a short-lived URL and increments the download count', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1', audioKey: 'raw.wav' } as never);

      const result = await service.getDownloadUrl('s1', 'u1');

      expect(result).toMatchObject({ url: 'https://r2/signed', expiresIn: 300 });
      expect(prisma.song.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { downloadCount: { increment: 1 } } }),
      );
    });
  });

  describe('findAll', () => {
    it('returns a paginated, filtered list', async () => {
      prisma.$transaction.mockResolvedValue([[{ id: 's1' }], 1] as never);

      const result = await service.findAll({ page: 1, limit: 20, genreId: 'g1' } as never);

      expect(result.data).toEqual([{ id: 's1' }]);
      expect(result.meta).toEqual({ total: 1, page: 1, limit: 20, totalPages: 1 });
    });
  });

  describe('create', () => {
    it('creates a song and connects the supplied themes', async () => {
      prisma.song.create.mockResolvedValue({ id: 's1' } as never);

      await service.create({ title: 'New', artistId: 'a1', themeIds: ['t1', 't2'] } as never);

      expect(prisma.song.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            themes: { create: [{ themeId: 't1' }, { themeId: 't2' }] },
          }),
        }),
      );
    });
  });

  describe('getMasterPlaylist', () => {
    it('rewrites variant URIs to authenticated endpoints carrying the token', async () => {
      jwt.verify.mockReturnValue({ purpose: 'stream', songId: 's1' });
      prisma.song.findUnique.mockResolvedValue({ hlsKey: 'songs/s1/hls/master.m3u8' } as never);
      r2.getObjectText.mockResolvedValue(
        '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=128000\n128k/index.m3u8',
      );

      const out = await service.getMasterPlaylist('s1', 'tok');

      expect(out).toContain('/api/v1/songs/s1/hls/128k/index.m3u8?st=tok');
    });
  });

  describe('getVariantPlaylist', () => {
    it('rejects an unknown bitrate variant', async () => {
      jwt.verify.mockReturnValue({ purpose: 'stream', songId: 's1' });

      await expect(service.getVariantPlaylist('s1', '999k', 'tok')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('rewrites segment URIs to presigned R2 URLs', async () => {
      jwt.verify.mockReturnValue({ purpose: 'stream', songId: 's1' });
      r2.getObjectText.mockResolvedValue('#EXTINF:10\nseg0.ts');

      const out = await service.getVariantPlaylist('s1', '128k', 'tok');

      expect(out).toContain('https://r2/signed');
    });
  });

  describe('shareSong', () => {
    it('records a share for an existing song', async () => {
      prisma.song.findUnique.mockResolvedValue({ id: 's1' } as never);

      await expect(service.shareSong('s1', 'u1', 'twitter')).resolves.toEqual({
        message: 'Share recorded',
      });
      expect(prisma.share.create).toHaveBeenCalled();
    });
  });
});
