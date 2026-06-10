import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { JwtModule } from '@nestjs/jwt';
import { SongsController } from './songs.controller';
import { SongsService } from './songs.service';
import { SongsAnalyticsProcessor } from './songs-analytics.processor';
import { MediaModule } from '../media/media.module';
import { QUEUES } from '../../common/constants/queues';

@Module({
  // JwtModule (no global signing config — stream tokens pass their own HS256
  // secret per call) lets SongsService mint and verify short-lived stream tokens.
  imports: [
    BullModule.registerQueue({ name: QUEUES.ANALYTICS }),
    MediaModule,
    JwtModule.register({}),
  ],
  controllers: [SongsController],
  providers: [SongsService, SongsAnalyticsProcessor],
  exports: [SongsService],
})
export class SongsModule {}
