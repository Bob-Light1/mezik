import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { R2Service } from './r2.service';
import { QUEUES, JOBS } from '../../common/constants/queues';
// crypto.randomUUID() is available natively since Node 16.7

@Injectable()
export class MediaUploadService {
  constructor(
    @InjectQueue(QUEUES.MEDIA_PROCESSING) private readonly mediaQueue: Queue,
    private readonly r2: R2Service,
  ) {}

  async enqueueAudioProcessing(userId: string, songId: string, file: Express.Multer.File) {
    const tempKey = `temp/audio/${crypto.randomUUID()}/${file.originalname}`;
    await this.r2.putObject(tempKey, file.buffer, file.mimetype, this.r2.getTempBucket());

    const job = await this.mediaQueue.add(
      JOBS.TRANSCODE_AUDIO,
      { userId, songId, tempKey, originalName: file.originalname },
      { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
    );

    return { jobId: job.id, status: 'queued', message: 'Audio processing started' };
  }

  async enqueueImageProcessing(
    userId: string,
    entityType: string,
    entityId: string,
    file: Express.Multer.File,
  ) {
    const tempKey = `temp/image/${crypto.randomUUID()}/${file.originalname}`;
    await this.r2.putObject(tempKey, file.buffer, file.mimetype, this.r2.getTempBucket());

    const job = await this.mediaQueue.add(
      JOBS.RESIZE_IMAGE,
      { userId, entityType, entityId, tempKey },
      { attempts: 3, backoff: { type: 'exponential', delay: 3000 } },
    );

    return { jobId: job.id, status: 'queued', message: 'Image processing started' };
  }
}
