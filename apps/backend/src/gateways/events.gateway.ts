import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { AppConfig } from '../config/configuration';

@WebSocketGateway({
  namespace: '/',
  cors: { origin: process.env.FRONTEND_URL ?? true, credentials: true },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppConfig, true>,
    @InjectPinoLogger(EventsGateway.name) private readonly logger: PinoLogger,
  ) {}

  async handleConnection(client: Socket) {
    const token = client.handshake.auth?.token as string | undefined;
    if (!token) {
      client.disconnect();
      return;
    }
    try {
      const secret =
        this.configService.get('JWT_PUBLIC_KEY', { infer: true }) ??
        this.configService.get('JWT_ACCESS_SECRET', { infer: true });
      const payload = this.jwtService.verify<{ sub: string }>(token, {
        secret,
        algorithms: ['RS256'],
      });
      client.data.userId = payload.sub;
      await client.join(`user:${payload.sub}`);
      this.logger.info({ userId: payload.sub }, 'WS client connected');
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.info(
      { userId: client.data.userId as string | undefined },
      'WS client disconnected',
    );
  }

  @SubscribeMessage('join:event')
  async handleJoinEvent(@ConnectedSocket() client: Socket, @MessageBody() eventId: string) {
    await client.join(`event:${eventId}`);
  }

  @SubscribeMessage('leave:event')
  async handleLeaveEvent(@ConnectedSocket() client: Socket, @MessageBody() eventId: string) {
    await client.leave(`event:${eventId}`);
  }

  broadcastSetlistUpdate(eventId: string, songs: unknown[]) {
    this.server.to(`event:${eventId}`).emit('setlist:updated', { eventId, songs });
  }

  broadcastAnnouncementNew(announcement: unknown) {
    this.server.emit('announcement:new', announcement);
  }

  broadcastTranslationReady(userId: string, payload: { lyricsId: string; language: string }) {
    this.server.to(`user:${userId}`).emit('translation:ready', payload);
  }

  broadcastPlaycountUpdated(songId: string, playCount: number) {
    this.server.emit('playcount:updated', { songId, playCount });
  }
}
