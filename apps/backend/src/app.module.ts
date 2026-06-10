import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import configuration, { validateConfig } from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ArtistsModule } from './modules/artists/artists.module';
import { AlbumsModule } from './modules/albums/albums.module';
import { GenresModule } from './modules/genres/genres.module';
import { ThemesModule } from './modules/themes/themes.module';
import { SongsModule } from './modules/songs/songs.module';
import { LyricsModule } from './modules/lyrics/lyrics.module';
import { PlaylistsModule } from './modules/playlists/playlists.module';
import { EventsModule } from './modules/events/events.module';
import { SearchModule } from './modules/search/search.module';
import { ChartsModule } from './modules/charts/charts.module';
import { DonationsModule } from './modules/donations/donations.module';
import { AnnouncementsModule } from './modules/announcements/announcements.module';
import { MediaModule } from './modules/media/media.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AdminModule } from './modules/admin/admin.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    // ── Config (global, validates env at startup) ──────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateConfig,
    }),

    // ── Structured logging ─────────────────────────────────────────────────
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true } }
            : undefined,
        redact: ['req.headers.authorization', 'req.body.password'],
        genReqId: () => crypto.randomUUID(),
      },
    }),

    // ── Rate limiting ────────────────────────────────────────────────────────
    // Default 100 req/min globally; auth routes tighten this via @Throttle.
    // NOTE: this uses the in-memory store (per-instance counters). When the
    // backend is scaled to multiple instances, install a shared store
    // (e.g. @nest-lab/throttler-storage-redis) and pass it as `storage` so the
    // limit is enforced cluster-wide, per the distributed-counter design.
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [{ ttl: 60_000, limit: 100 }],
      }),
    }),

    // ── BullMQ — base Redis connection ────────────────────────────────────
    BullModule.forRootAsync({
      useFactory: () => {
        const restUrl = process.env.UPSTASH_REDIS_REST_URL ?? 'redis://localhost';
        const isHttps = restUrl.startsWith('https://');
        return {
          connection: {
            host: new URL(restUrl).hostname,
            port: isHttps ? 6380 : 6379,
            username: 'default',
            password: process.env.UPSTASH_REDIS_REST_TOKEN,
            tls: isHttps ? {} : undefined,
          },
        };
      },
    }),

    // ── Cron scheduler (daily cleanup, etc.) ──────────────────────────────
    ScheduleModule.forRoot(),

    // ── Core infrastructure ────────────────────────────────────────────────
    PrismaModule,
    RedisModule,

    // ── Feature modules ───────────────────────────────────────────────────
    AuthModule,
    UsersModule,
    ArtistsModule,
    AlbumsModule,
    GenresModule,
    ThemesModule,
    SongsModule,
    LyricsModule,
    PlaylistsModule,
    EventsModule,
    SearchModule,
    ChartsModule,
    DonationsModule,
    AnnouncementsModule,
    MediaModule,
    NotificationsModule,
    AdminModule,
    HealthModule,
  ],
  providers: [
    // Activate rate limiting globally; @Throttle overrides per-route limits.
    // Without this the ThrottlerModule config and all @Throttle decorators are inert.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Persist an audit trail of state-changing admin actions (§6.4).
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
