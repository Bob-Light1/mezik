import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { IoAdapter } from '@nestjs/platform-socket.io';
import helmet from 'helmet';
import * as Sentry from '@sentry/node';
import { AppModule } from './app.module';
import { AppConfig } from './config/configuration';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { ZodValidationPipe } from './common/pipes/zod-validation.pipe';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });

  // ── Structured logging via Pino ──────────────────────────────────────────
  app.useLogger(app.get(Logger));

  const config = app.get<ConfigService<AppConfig, true>>(ConfigService);
  const isProduction = config.get('NODE_ENV') === 'production';

  // ── Sentry error tracking ────────────────────────────────────────────────
  const sentryDsn = config.get('SENTRY_DSN', { infer: true });
  if (sentryDsn) {
    Sentry.init({ dsn: sentryDsn, environment: config.get('NODE_ENV') });
  }

  // ── Security headers ─────────────────────────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: isProduction,
      crossOriginEmbedderPolicy: isProduction,
    }),
  );

  // ── CORS — locked to frontend origin only ────────────────────────────────
  app.enableCors({
    origin: config.get('FRONTEND_URL'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // ── WebSocket adapter (Socket.io) ────────────────────────────────────────
  app.useWebSocketAdapter(new IoAdapter(app));

  // ── Global prefix (health is excluded so it stays at /health) ───────────
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });

  // ── Global pipes / filters / interceptors ────────────────────────────────
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter(), new PrismaExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  // ── Swagger — disabled in production ────────────────────────────────────
  if (!isProduction) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('mezik API')
      .setDescription('Premium Global Music Streaming Platform — Backend API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  // ── Graceful shutdown ────────────────────────────────────────────────────
  app.enableShutdownHooks();

  const port = config.get('PORT');
  await app.listen(port);
}

bootstrap();
