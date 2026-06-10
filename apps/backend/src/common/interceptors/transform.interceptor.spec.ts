import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of, lastValueFrom } from 'rxjs';
import { TransformInterceptor } from './transform.interceptor';

describe('TransformInterceptor', () => {
  it('wraps the handler payload in the standard envelope', async () => {
    const interceptor = new TransformInterceptor();
    const context = {
      switchToHttp: () => ({ getResponse: () => ({ statusCode: 201 }) }),
    } as unknown as ExecutionContext;
    const next: CallHandler = { handle: () => of({ id: 's1' }) };

    const result = await lastValueFrom(interceptor.intercept(context, next));

    expect(result).toMatchObject({ data: { id: 's1' }, statusCode: 201 });
    expect(typeof result.timestamp).toBe('string');
  });
});
