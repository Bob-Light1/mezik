import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { ZodValidationPipe } from '../src/common/pipes/zod-validation.pipe';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaExceptionFilter } from '../src/common/filters/prisma-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

/**
 * Canonical end-to-end smoke test. Boots the real Nest application with the same
 * global prefix / pipes / filters / interceptors as production (see src/main.ts).
 *
 * Requires the test infrastructure to be running:
 *   docker compose -f docker-compose.test.yml up -d
 *   npx prisma migrate deploy
 *
 * As more flows are added (auth → login → me, playlist CRUD, donation webhook…),
 * mirror the journeys listed in §10.2 of the design document here, seeding data
 * through Prisma in `beforeAll`.
 */
describe('App (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    // Replicate the production HTTP contract from main.ts.
    app.setGlobalPrefix('api/v1', { exclude: ['health'] });
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter(), new PrismaExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('GET /health', () => {
    it('reports overall service health', async () => {
      const res = await request(app.getHttpServer()).get('/health');
      // Terminus returns 200 when all indicators are up, 503 otherwise.
      expect([200, 503]).toContain(res.status);
      expect(res.body).toHaveProperty('status');
    });
  });

  describe('POST /api/v1/auth/register', () => {
    it('rejects an invalid payload with 400 (Zod validation, no DB hit)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'not-an-email', password: '123' });

      expect(res.status).toBe(400);
    });
  });
});
