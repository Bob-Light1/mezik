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
import { ArtistsService } from './artists.service';
import {
  CreateArtistDto,
  CreateArtistSchema,
  UpdateArtistDto,
  UpdateArtistSchema,
} from './dto/artist.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PaginationSchema } from '../../common/dto/pagination.dto';

@ApiTags('artists')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('artists')
export class ArtistsController {
  constructor(private readonly artistsService: ArtistsService) {}

  @Public()
  @Get()
  findAll(@Query(new ZodValidationPipe(PaginationSchema)) query: { page: number; limit: number }) {
    return this.artistsService.findAll(query.page, query.limit);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.artistsService.findOne(id);
  }

  @Get('me/profile')
  getMyArtistProfile(@CurrentUser() user: User) {
    return this.artistsService.findByUser(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(CreateArtistSchema)) dto: CreateArtistDto,
  ) {
    return this.artistsService.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(UpdateArtistSchema)) dto: UpdateArtistDto,
  ) {
    return this.artistsService.update(id, user.id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string) {
    return this.artistsService.remove(id);
  }
}
