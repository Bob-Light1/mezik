import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Role, User } from '@prisma/client';
import { Request, Response } from 'express';
import { SongsService } from './songs.service';
import {
  CreateSongDto,
  CreateSongSchema,
  UpdateSongDto,
  UpdateSongSchema,
  QuerySongsSchema,
} from './dto/song.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('songs')
@Controller('songs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SongsController {
  constructor(private readonly songsService: SongsService) {}

  @Public()
  @Get()
  findAll(
    @Query(new ZodValidationPipe(QuerySongsSchema))
    query: {
      page: number;
      limit: number;
      artistId?: string;
      genreId?: string;
      isPublished?: boolean;
    },
  ) {
    return this.songsService.findAll(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.songsService.findOne(id);
  }

  // Public route, but a valid token (if sent) upgrades the response from the
  // 30s preview to the full stream. OptionalJwtAuthGuard populates req.user
  // without rejecting anonymous callers; @Public() bypasses the class JwtAuthGuard.
  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id/stream')
  stream(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as User | undefined;
    return this.songsService.getStreamUrl(id, user?.id);
  }

  // HLS manifest endpoints. They emit raw m3u8 text (not the JSON envelope), so
  // they write to the response directly to bypass the global TransformInterceptor.
  // Auth travels as the `st` stream token in the query string rather than a
  // Bearer header, so native (Safari) HLS playback — which cannot set request
  // headers on segment/playlist fetches — works as well as hls.js.
  @Public()
  @Get(':id/hls/master.m3u8')
  async masterPlaylist(
    @Param('id') id: string,
    @Query('st') st: string,
    @Res() res: Response,
  ): Promise<void> {
    const playlist = await this.songsService.getMasterPlaylist(id, st);
    res.type('application/vnd.apple.mpegurl').set('Cache-Control', 'no-store').send(playlist);
  }

  @Public()
  @Get(':id/hls/:variant/index.m3u8')
  async variantPlaylist(
    @Param('id') id: string,
    @Param('variant') variant: string,
    @Query('st') st: string,
    @Res() res: Response,
  ): Promise<void> {
    const playlist = await this.songsService.getVariantPlaylist(id, variant, st);
    res.type('application/vnd.apple.mpegurl').set('Cache-Control', 'no-store').send(playlist);
  }

  @ApiBearerAuth()
  @Get(':id/download')
  download(@Param('id') id: string, @CurrentUser() user: User) {
    return this.songsService.getDownloadUrl(id, user.id);
  }

  @ApiBearerAuth()
  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  like(@Param('id') id: string, @CurrentUser() user: User) {
    return this.songsService.likeSong(id, user.id);
  }

  @ApiBearerAuth()
  @Post(':id/share')
  @HttpCode(HttpStatus.OK)
  share(@Param('id') id: string, @CurrentUser() user: User, @Body() body: { platform?: string }) {
    return this.songsService.shareSong(id, user.id, body.platform);
  }

  @ApiBearerAuth()
  @Post()
  @Roles(Role.ADMIN)
  create(@Body(new ZodValidationPipe(CreateSongSchema)) dto: CreateSongDto) {
    return this.songsService.create(dto);
  }

  // Artist can update their own songs; admin can update any
  @ApiBearerAuth()
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateSongSchema)) dto: UpdateSongDto,
    @CurrentUser() user: User,
  ) {
    return this.songsService.update(id, dto, user.id, user.role === Role.ADMIN);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.songsService.remove(id);
  }
}
