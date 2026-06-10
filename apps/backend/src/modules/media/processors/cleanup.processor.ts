import { Cron, CronExpression } from '@nestjs/schedule';
import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Queue, Job } from 'bullmq';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../../../config/configuration';
import { QUEUES, JOBS } from '../../../common/constants/queues';

const TEMP_MAX_AGE_HOURS = 24;

@Processor(QUEUES.CLEANUP)
export class CleanupProcessor extends WorkerHost {
  private readonly s3: S3Client;
  private readonly tempBucket: string;

  constructor(
    @InjectQueue(QUEUES.CLEANUP) private readonly cleanupQueue: Queue,
    private readonly configService: ConfigService<AppConfig, true>,
    @InjectPinoLogger(CleanupProcessor.name) private readonly logger: PinoLogger,
  ) {
    super();
    this.s3 = new S3Client({
      region: 'auto',
      endpoint: this.configService.get('R2_ENDPOINT', { infer: true }),
      credentials: {
        accessKeyId: this.configService.get('R2_ACCESS_KEY_ID', { infer: true }),
        secretAccessKey: this.configService.get('R2_SECRET_ACCESS_KEY', { infer: true }),
      },
    });
    this.tempBucket = this.configService.get('R2_BUCKET_TEMP', { infer: true });
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async schedulePurge() {
    await this.cleanupQueue.add(
      JOBS.PURGE_TEMP_MEDIA,
      {},
      {
        removeOnComplete: true,
        removeOnFail: 100,
      },
    );
    this.logger.info('Temp media cleanup job enqueued');
  }

  async process(job: Job) {
    if (job.name !== JOBS.PURGE_TEMP_MEDIA) return;

    const cutoff = Date.now() - TEMP_MAX_AGE_HOURS * 60 * 60 * 1000;
    let deleted = 0;
    let continuationToken: string | undefined;

    do {
      const list = await this.s3.send(
        new ListObjectsV2Command({
          Bucket: this.tempBucket,
          Prefix: 'temp/',
          ContinuationToken: continuationToken,
        }),
      );

      const stale = (list.Contents ?? []).filter(
        (obj) => obj.LastModified && obj.LastModified.getTime() < cutoff,
      );

      if (stale.length > 0) {
        await this.s3.send(
          new DeleteObjectsCommand({
            Bucket: this.tempBucket,
            Delete: { Objects: stale.map((o) => ({ Key: o.Key! })) },
          }),
        );
        deleted += stale.length;
      }

      continuationToken = list.IsTruncated ? list.NextContinuationToken : undefined;
    } while (continuationToken);

    this.logger.info({ deleted }, 'Temp media cleanup complete');
    return { deleted };
  }
}
