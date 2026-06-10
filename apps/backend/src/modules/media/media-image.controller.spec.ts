import { BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import { MediaImageController } from './media-image.controller';
import { R2Service } from './r2.service';

describe('MediaImageController', () => {
  let controller: MediaImageController;
  let getPresignedUrl: jest.Mock;
  let res: { setHeader: jest.Mock; redirect: jest.Mock };

  beforeEach(() => {
    getPresignedUrl = jest.fn().mockResolvedValue('https://signed.example/cover');
    const r2 = { getPresignedUrl } as unknown as R2Service;
    controller = new MediaImageController(r2);
    res = { setHeader: jest.fn(), redirect: jest.fn() };
  });

  const call = (key: string) => controller.getImage(key, res as unknown as Response);

  describe('valid cover/avatar keys', () => {
    it.each([
      'songs/s1/covers/600.webp',
      'artists/a1/covers/600.webp',
      'albums/al1/covers/300.webp',
    ])('redirects %s to a presigned URL (302) with a cache header', async (key) => {
      await call(key);

      // Presigned with the 1-hour image TTL.
      expect(getPresignedUrl).toHaveBeenCalledWith(key, undefined, 3600);
      // The redirect itself is cacheable; the signed target is not stored here.
      expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'public, max-age=1800');
      expect(res.redirect).toHaveBeenCalledWith(302, 'https://signed.example/cover');
    });
  });

  describe('rejected keys (allow-list guards against a presigning oracle)', () => {
    it.each([
      ['the original audio object', 'songs/s1/original.mp3'],
      ['the mp3 preview', 'songs/s1/preview.mp3'],
      ['an HLS playlist', 'songs/s1/hls/master.m3u8'],
      ['an HLS segment', 'songs/s1/hls/128k/000.ts'],
      ['a non-webp cover', 'artists/a1/covers/600.png'],
      ['an unknown entity type', 'users/u1/covers/600.webp'],
      ['a path-traversal attempt', 'songs/../secrets/covers/600.webp'],
      ['an empty key', ''],
    ])('rejects %s with 400 and never presigns', async (_label, key) => {
      await expect(call(key)).rejects.toBeInstanceOf(BadRequestException);
      expect(getPresignedUrl).not.toHaveBeenCalled();
      expect(res.redirect).not.toHaveBeenCalled();
    });
  });
});
