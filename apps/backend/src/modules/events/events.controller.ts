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
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { EventsService } from './events.service';
import {
  CreateEventSchema,
  UpdateEventSchema,
  AddEventSongSchema,
  ReorderSetlistSchema,
  CreateEventDto,
  UpdateEventDto,
  AddEventSongDto,
  ReorderSetlistDto,
} from './dto/event.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('events')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // Public, but a valid token lets the owning artist also see their private events.
  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  findAll(@Request() req: { user?: User }) {
    return this.eventsService.findAll(req.user?.id);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: { user?: User }) {
    return this.eventsService.findOne(id, req.user?.id);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(CreateEventSchema)) dto: CreateEventDto,
  ) {
    return this.eventsService.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(UpdateEventSchema)) dto: UpdateEventDto,
  ) {
    return this.eventsService.update(id, user.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.eventsService.remove(id, user.id);
  }

  @Post(':id/songs')
  addSong(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(AddEventSongSchema)) dto: AddEventSongDto,
  ) {
    return this.eventsService.addSong(id, user.id, dto);
  }

  @Delete(':id/songs/:songId')
  @HttpCode(HttpStatus.OK)
  removeSong(@Param('id') id: string, @Param('songId') songId: string, @CurrentUser() user: User) {
    return this.eventsService.removeSong(id, songId, user.id);
  }

  @Patch(':id/reorder')
  @HttpCode(HttpStatus.OK)
  reorder(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(ReorderSetlistSchema)) dto: ReorderSetlistDto,
  ) {
    return this.eventsService.reorder(id, user.id, dto);
  }
}
