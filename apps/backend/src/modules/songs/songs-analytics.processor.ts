import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { QUEUES, JOBS } from '../../common/constants/queues';

type IncrementPlaysJob = { songId: string };

@Processor(QUEUES.ANALYTICS)
export class SongsAnalyticsProcessor extends WorkerHost {
  private readonly logger = new Logger(SongsAnalyticsProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    super();
  }

  async process(job: Job<IncrementPlaysJob>) {
    if (job.name !== JOBS.INCREMENT_PLAYS) return;

    const { songId } = job.data;

    await this.prisma.song.update({
      where: { id: songId },
      data: { playCount: { increment: 1 } },
    });

    // Invalidate cached song metadata and charts so counts stay fresh
    await this.redis.del(`song:${songId}:metadata`);
    await this.redis.delPattern('charts:*');

    this.logger.debug(`Play count incremented for song ${songId}`);
  }
}
