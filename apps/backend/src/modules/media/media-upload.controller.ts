import {
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { memoryStorage } from 'multer';
import { MediaUploadService } from './media-upload.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

const ALLOWED_AUDIO_MIMES = ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/aac', 'audio/ogg'];
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];

// Magic bytes for MIME validation
const MAGIC_BYTES: Record<string, number[][]> = {
  'audio/mpeg': [
    [0xff, 0xfb],
    [0xff, 0xf3],
    [0xff, 0xf2],
    [0x49, 0x44, 0x33],
  ],
  'audio/wav': [[0x52, 0x49, 0x46, 0x46]],
  'audio/flac': [[0x66, 0x4c, 0x61, 0x43]],
  'audio/ogg': [[0x4f, 0x67, 0x67, 0x53]],
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]],
};

function validateMagicBytes(buffer: Buffer, declaredMime: string): boolean {
  const signatures = MAGIC_BYTES[declaredMime];
  if (!signatures) return false;
  return signatures.some((sig) => sig.every((byte, i) => buffer[i] === byte));
}

@ApiTags('media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('media')
export class MediaUploadController {
  constructor(private readonly mediaUploadService: MediaUploadService) {}

  @Post('audio')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadAudio(
    @CurrentUser() user: User,
    @UploadedFile(
      new ParseFilePipe({ validators: [new MaxFileSizeValidator({ maxSize: 200 * 1024 * 1024 })] }),
    )
    file: Express.Multer.File,
    @Body('songId') songId: string,
  ) {
    if (!ALLOWED_AUDIO_MIMES.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported audio format');
    }
    if (!validateMagicBytes(file.buffer, file.mimetype)) {
      throw new BadRequestException('File content does not match declared MIME type');
    }
    return this.mediaUploadService.enqueueAudioProcessing(user.id, songId, file);
  }

  @Post('image')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadImage(
    @CurrentUser() user: User,
    @UploadedFile(
      new ParseFilePipe({ validators: [new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 })] }),
    )
    file: Express.Multer.File,
    @Body('entityType') entityType: string,
    @Body('entityId') entityId: string,
  ) {
    if (!ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported image format');
    }
    if (!validateMagicBytes(file.buffer, file.mimetype)) {
      throw new BadRequestException('File content does not match declared MIME type');
    }
    return this.mediaUploadService.enqueueImageProcessing(user.id, entityType, entityId, file);
  }
}
