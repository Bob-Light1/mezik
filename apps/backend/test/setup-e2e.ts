import { generateKeyPairSync } from 'node:crypto';

/**
 * Environment bootstrap for end-to-end (integration) tests.
 *
 * Runs before the Nest application is created. It fills `process.env` with
 * test-safe values so the Zod config validation (src/config/configuration.ts)
 * passes without a real `.env`. Outbound services (Stripe, Resend, DeepL, OpenAI,
 * R2, Google) are never actually contacted in e2e flows — their keys only need to
 * be syntactically present — but PostgreSQL and Redis ARE required: point them at
 * the disposable containers from docker-compose.test.yml.
 *
 *   docker compose -f docker-compose.test.yml up -d
 *   npx prisma migrate deploy   # against DATABASE_URL below
 *   npm run test:e2e
 *
 * Real CI secrets must never live here; everything below is throwaway.
 */

// RS256 keypair generated fresh per run so access-token signing/verification works.
const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const defaults: Record<string, string> = {
  NODE_ENV: 'test',
  PORT: '3001',
  APP_URL: 'http://localhost:3001',
  FRONTEND_URL: 'http://localhost:3000',

  // Disposable containers from docker-compose.test.yml
  DATABASE_URL: 'postgresql://mezik_test:mezik_test@localhost:5433/mezik_test',
  UPSTASH_REDIS_REST_URL: 'redis://localhost:6380',
  UPSTASH_REDIS_REST_TOKEN: 'test-token',

  JWT_ACCESS_SECRET: privateKey,
  JWT_PUBLIC_KEY: publicKey,
  JWT_REFRESH_SECRET: 'e2e-refresh-secret-at-least-32-characters-long',

  R2_ACCOUNT_ID: 'test-account',
  R2_ACCESS_KEY_ID: 'test-key',
  R2_SECRET_ACCESS_KEY: 'test-secret',
  R2_ENDPOINT: 'https://test.r2.cloudflarestorage.com',
  R2_BUCKET_TEMP: 'mezik-temp-test',
  R2_BUCKET_MEDIA: 'mezik-media-test',

  STRIPE_SECRET_KEY: 'sk_test_dummy',
  STRIPE_WEBHOOK_SECRET: 'whsec_dummy',

  RESEND_API_KEY: 're_dummy',
  EMAIL_FROM: 'test@mezik.app',

  DEEPL_API_KEY: 'deepl-dummy',
  OPENAI_API_KEY: 'sk-dummy',

  GOOGLE_CLIENT_ID: 'google-client-id',
  GOOGLE_CLIENT_SECRET: 'google-client-secret',
};

// Don't clobber values a developer already exported in their shell.
for (const [key, value] of Object.entries(defaults)) {
  if (process.env[key] === undefined) process.env[key] = value;
}
