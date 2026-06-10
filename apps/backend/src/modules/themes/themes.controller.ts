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
import { Role } from '@prisma/client';
import { ThemesService } from './themes.service';
import {
  CreateThemeSchema,
  UpdateThemeSchema,
  CreateThemeDto,
  UpdateThemeDto,
} from './dto/theme.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PaginationSchema } from '../../common/dto/pagination.dto';

@ApiTags('themes')
@Controller('themes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ThemesController {
  constructor(private readonly themesService: ThemesService) {}

  @Public() @Get() findAll() {
    return this.themesService.findAll();
  }
  @Public() @Get(':id') findOne(@Param('id') id: string) {
    return this.themesService.findOne(id);
  }

  @Public()
  @Get(':id/songs')
  findSongs(
    @Param('id') id: string,
    @Query(new ZodValidationPipe(PaginationSchema)) q: { page: number; limit: number },
  ) {
    return this.themesService.findSongsByTheme(id, q.page, q.limit);
  }

  @ApiBearerAuth()
  @Post()
  @Roles(Role.ADMIN)
  create(@Body(new ZodValidationPipe(CreateThemeSchema)) dto: CreateThemeDto) {
    return this.themesService.create(dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @Roles(Role.ADMIN)
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateThemeSchema)) dto: UpdateThemeDto,
  ) {
    return this.themesService.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.themesService.remove(id);
  }
}
