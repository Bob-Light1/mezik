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
import { AlbumsService } from './albums.service';
import {
  CreateAlbumSchema,
  UpdateAlbumSchema,
  CreateAlbumDto,
  UpdateAlbumDto,
} from './dto/album.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PaginationSchema } from '../../common/dto/pagination.dto';

@ApiTags('albums')
@Controller('albums')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AlbumsController {
  constructor(private readonly albumsService: AlbumsService) {}

  @Public()
  @Get()
  findAll(@Query(new ZodValidationPipe(PaginationSchema)) q: { page: number; limit: number }) {
    return this.albumsService.findAll(q.page, q.limit);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.albumsService.findOne(id);
  }

  @ApiBearerAuth()
  @Post()
  @Roles(Role.ADMIN)
  create(@Body(new ZodValidationPipe(CreateAlbumSchema)) dto: CreateAlbumDto) {
    return this.albumsService.create(dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @Roles(Role.ADMIN)
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateAlbumSchema)) dto: UpdateAlbumDto,
  ) {
    return this.albumsService.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.albumsService.remove(id);
  }
}
