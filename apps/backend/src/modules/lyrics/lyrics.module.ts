import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { LyricsController } from './lyrics.controller';
import { LyricsService } from './lyrics.service';
import { LyricsTranslationProcessor } from './lyrics-translation.processor';
import { GatewayModule } from '../../gateways/gateway.module';
import { QUEUES } from '../../common/constants/queues';

@Module({
  imports: [BullModule.registerQueue({ name: QUEUES.LYRICS_AI }), GatewayModule],
  controllers: [LyricsController],
  providers: [LyricsService, LyricsTranslationProcessor],
})
export class LyricsModule {}
