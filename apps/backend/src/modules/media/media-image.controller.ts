import { Controller, Get, Query, Res, BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { R2Service } from './r2.service';

// Covers and avatars are processed to `{songs|artists|albums}/{id}/covers/{size}.webp`
// (see MediaProcessor). Restricting this public endpoint to that shape stops it
// from becoming a presigning oracle for private audio objects (original/preview/HLS).
const IMAGE_KEY_PATTERN = /^(songs|artists|albums)\/[A-Za-z0-9_-]+\/covers\/[A-Za-z0-9_.-]+\.webp$/;
const IMAGE_URL_TTL_SECONDS = 3600;
// Browsers/CDNs may reuse the redirect for half the signature's lifetime before
// re-hitting the API for a fresh signature; the signed target is never cached here.
const REDIRECT_CACHE_SECONDS = 1800;

/**
 * Public image resolver: turns a stored cover/avatar object key into a short-lived
 * presigned R2 URL via a 302 redirect, so `<img>`/`next/image` can point at a
 * stable, cacheable API URL instead of an expiring signature.
 */
@ApiTags('media')
@Controller('media')
export class MediaImageController {
  constructor(private readonly r2: R2Service) {}

  @Public()
  @Get('image')
  @ApiOperation({ summary: 'Redirect to a presigned URL for a cover/avatar image key' })
  async getImage(@Query('key') key: string, @Res() res: Response): Promise<void> {
    if (!key || !IMAGE_KEY_PATTERN.test(key)) {
      throw new BadRequestException('Invalid image key');
    }
    const url = await this.r2.getPresignedUrl(key, undefined, IMAGE_URL_TTL_SECONDS);
    res.setHeader('Cache-Control', `public, max-age=${REDIRECT_CACHE_SECONDS}`);
    res.redirect(302, url);
  }
}
