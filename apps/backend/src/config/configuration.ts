import { z } from 'zod';

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),
  APP_URL: z.string().url(),
  FRONTEND_URL: z.string().url(),

  DATABASE_URL: z.string().min(1),

  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

  // RS256 PEM keys — stored with literal \n in env, expanded here.
  // JWT_ACCESS_SECRET is the private key (signing). JWT_PUBLIC_KEY is the matching
  // public key (verification); when omitted, the private key is used to verify too.
  JWT_ACCESS_SECRET: z.string().min(1),
  JWT_PUBLIC_KEY: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().min(32),

  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_ENDPOINT: z.string().url(),
  R2_BUCKET_TEMP: z.string().default('mezik-temp'),
  R2_BUCKET_MEDIA: z.string().default('mezik-media'),

  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),

  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().email(),

  DEEPL_API_KEY: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),

  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),

  POSTHOG_API_KEY: z.string().optional(),
  POSTHOG_HOST: z.string().url().optional(),

  SENTRY_DSN: z.string().url().optional(),
  GRAFANA_PUSH_URL: z.string().url().optional(),
  GRAFANA_API_KEY: z.string().optional(),
});

export type AppConfig = z.infer<typeof configSchema>;

export function validateConfig(config: Record<string, unknown>): AppConfig {
  const result = configSchema.safeParse(config);
  if (!result.success) {
    throw new Error(
      `Environment variable validation failed:\n${result.error.errors
        .map((e) => `  ${e.path.join('.')}: ${e.message}`)
        .join('\n')}`,
    );
  }
  // Expand literal \n sequences in the PEM keys
  result.data.JWT_ACCESS_SECRET = result.data.JWT_ACCESS_SECRET.replace(/\\n/g, '\n');
  if (result.data.JWT_PUBLIC_KEY) {
    result.data.JWT_PUBLIC_KEY = result.data.JWT_PUBLIC_KEY.replace(/\\n/g, '\n');
  }
  return result.data;
}

export default () => validateConfig(process.env as Record<string, unknown>);
