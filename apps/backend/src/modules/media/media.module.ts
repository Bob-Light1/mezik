import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { MediaUploadController } from './media-upload.controller';
import { MediaImageController } from './media-image.controller';
import { MediaUploadService } from './media-upload.service';
import { R2Service } from './r2.service';
import { MediaProcessor } from './processors/media.processor';
import { CleanupProcessor } from './processors/cleanup.processor';
import { QUEUES } from '../../common/constants/queues';

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUES.MEDIA_PROCESSING }),
    BullModule.registerQueue({ name: QUEUES.CLEANUP }),
    MulterModule.register({ storage: memoryStorage() }),
  ],
  controllers: [MediaUploadController, MediaImageController],
  providers: [MediaUploadService, R2Service, MediaProcessor, CleanupProcessor],
  exports: [R2Service],
})
export class MediaModule {}
