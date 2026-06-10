import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { AppConfig } from '../config/configuration';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  readonly client: Redis;

  constructor(private readonly config: ConfigService<AppConfig, true>) {
    const restUrl = config.get('UPSTASH_REDIS_REST_URL', { infer: true });
    const token = config.get('UPSTASH_REDIS_REST_TOKEN', { infer: true });

    // Upstash provides an HTTPS REST URL; ioredis needs redis:// or rediss://.
    // Convert automatically so the same env var works for both REST and TCP clients.
    let tcpUrl: string;
    if (restUrl.startsWith('https://')) {
      const hostname = new URL(restUrl).hostname;
      tcpUrl = `rediss://default:${token}@${hostname}:6380`;
    } else {
      tcpUrl = restUrl;
    }

    this.client = new Redis(tcpUrl, {
      tls: tcpUrl.startsWith('rediss://') ? {} : undefined,
      maxRetriesPerRequest: 3,
      lazyConnect: false,
    });

    this.client.on('connect', () => this.logger.log('Redis connected'));
    this.client.on('error', (err) => this.logger.error('Redis error', err));
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length > 0) await this.client.del(...keys);
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  }

  async setJson<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    await this.set(key, JSON.stringify(value), ttlSeconds);
  }

  /**
   * Delete all keys matching a glob pattern.
   * Used for cache invalidation after writes (e.g., invalidating all chart pages).
   */
  async delPattern(pattern: string): Promise<void> {
    const keys = await this.client.keys(pattern);
    if (keys.length > 0) await this.client.del(...keys);
  }
}
