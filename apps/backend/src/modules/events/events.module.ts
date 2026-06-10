import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { GatewayModule } from '../../gateways/gateway.module';

@Module({
  imports: [GatewayModule],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
