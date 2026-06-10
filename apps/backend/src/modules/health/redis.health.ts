import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult, HealthCheckError } from '@nestjs/terminus';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class RedisHealthIndicator extends HealthIndicator {
  constructor(private readonly redis: RedisService) {
    super();
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      await this.redis.set('__health__', '1', 5);
      const val = await this.redis.get('__health__');
      const isOk = val === '1';
      const result = this.getStatus(key, isOk);
      if (isOk) return result;
      throw new HealthCheckError('Redis check failed', result);
    } catch (err) {
      const result = this.getStatus(key, false, { message: String(err) });
      throw new HealthCheckError('Redis check failed', result);
    }
  }
}
