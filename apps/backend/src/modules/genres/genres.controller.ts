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
import { Role } from '@prisma/client';
import { GenresService } from './genres.service';
import {
  CreateGenreSchema,
  UpdateGenreSchema,
  CreateGenreDto,
  UpdateGenreDto,
} from './dto/genre.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('genres')
@Controller('genres')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GenresController {
  constructor(private readonly genresService: GenresService) {}

  @Public() @Get() findAll() {
    return this.genresService.findAll();
  }
  @Public() @Get(':id') findOne(@Param('id') id: string) {
    return this.genresService.findOne(id);
  }

  @ApiBearerAuth()
  @Post()
  @Roles(Role.ADMIN)
  create(@Body(new ZodValidationPipe(CreateGenreSchema)) dto: CreateGenreDto) {
    return this.genresService.create(dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @Roles(Role.ADMIN)
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateGenreSchema)) dto: UpdateGenreDto,
  ) {
    return this.genresService.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.genresService.remove(id);
  }
}
