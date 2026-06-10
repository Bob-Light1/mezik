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
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Role, User } from '@prisma/client';
import { LyricsService } from './lyrics.service';
import {
  CreateLyricsDto,
  CreateLyricsSchema,
  UpdateLyricsDto,
  UpdateLyricsSchema,
  TranslateLyricsDto,
  TranslateLyricsSchema,
} from './dto/lyrics.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('lyrics')
@Controller('lyrics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LyricsController {
  constructor(private readonly lyricsService: LyricsService) {}

  @Public()
  @Get('song/:songId')
  findBySong(@Param('songId') songId: string, @Query('lang') lang?: string) {
    return this.lyricsService.findBySong(songId, lang);
  }

  @ApiBearerAuth()
  @Get(':id/translation/:lang')
  getTranslation(@Param('id') id: string, @Param('lang') lang: string) {
    return this.lyricsService.getTranslation(id, lang);
  }

  @ApiBearerAuth()
  @Post(':id/translate')
  @HttpCode(HttpStatus.ACCEPTED)
  requestTranslation(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(TranslateLyricsSchema)) dto: TranslateLyricsDto,
    @CurrentUser() user: User,
  ) {
    return this.lyricsService.requestTranslation(id, dto, user.id);
  }

  @ApiBearerAuth()
  @Post()
  @Roles(Role.ADMIN)
  create(@Body(new ZodValidationPipe(CreateLyricsSchema)) dto: CreateLyricsDto) {
    return this.lyricsService.create(dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @Roles(Role.ADMIN)
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateLyricsSchema)) dto: UpdateLyricsDto,
  ) {
    return this.lyricsService.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.lyricsService.remove(id);
  }
}
