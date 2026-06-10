import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { RedisService } from '../redis/redis.service';

/**
 * Deep mock of RedisService — used to assert cache get/set behaviour without a live
 * Redis/Upstash connection. `getJson`/`setJson`/`del`/`delPattern` are all jest mocks.
 */
export type MockRedis = DeepMockProxy<RedisService>;

export const createRedisMock = (): MockRedis => mockDeep<RedisService>();
