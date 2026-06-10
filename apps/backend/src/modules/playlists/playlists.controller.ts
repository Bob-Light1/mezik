import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { PlaylistsService } from './playlists.service';
import {
  CreatePlaylistSchema,
  UpdatePlaylistSchema,
  AddSongSchema,
  ReorderPlaylistSchema,
  CreatePlaylistDto,
  UpdatePlaylistDto,
  AddSongDto,
  ReorderPlaylistDto,
} from './dto/playlist.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('playlists')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('playlists')
export class PlaylistsController {
  constructor(private readonly playlistsService: PlaylistsService) {}

  @Get() findAll(@CurrentUser() user: User) {
    return this.playlistsService.findAllByUser(user.id);
  }

  @Get(':id') findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.playlistsService.findOne(id, user.id);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(CreatePlaylistSchema)) dto: CreatePlaylistDto,
  ) {
    return this.playlistsService.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(UpdatePlaylistSchema)) dto: UpdatePlaylistDto,
  ) {
    return this.playlistsService.update(id, user.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.playlistsService.remove(id, user.id);
  }

  @Post(':id/songs')
  addSong(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(AddSongSchema)) dto: AddSongDto,
  ) {
    return this.playlistsService.addSong(id, user.id, dto);
  }

  @Delete(':id/songs/:songId')
  @HttpCode(HttpStatus.OK)
  removeSong(@Param('id') id: string, @Param('songId') songId: string, @CurrentUser() user: User) {
    return this.playlistsService.removeSong(id, songId, user.id);
  }

  @Patch(':id/reorder')
  @HttpCode(HttpStatus.OK)
  reorder(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(ReorderPlaylistSchema)) dto: ReorderPlaylistDto,
  ) {
    return this.playlistsService.reorder(id, user.id, dto);
  }
}
