import { BadRequestException, ArgumentMetadata } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const schema = z.object({ name: z.string().min(1) });
  const noMeta = {} as ArgumentMetadata;

  it('returns parsed data for a valid value (explicit schema)', () => {
    const pipe = new ZodValidationPipe(schema);

    expect(pipe.transform({ name: 'ok' }, noMeta)).toEqual({ name: 'ok' });
  });

  it('throws BadRequest with field-level messages for an invalid value', () => {
    const pipe = new ZodValidationPipe(schema);

    try {
      pipe.transform({ name: '' }, noMeta);
      fail('expected a BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toMatchObject({
        error: 'Validation Error',
        message: expect.arrayContaining([expect.stringContaining('name')]),
      });
    }
  });

  it('falls back to the DTO class static schema from metatype', () => {
    class CreateDto {
      static schema = schema;
    }
    const pipe = new ZodValidationPipe();

    expect(
      pipe.transform({ name: 'ok' }, { metatype: CreateDto } as unknown as ArgumentMetadata),
    ).toEqual({ name: 'ok' });
  });

  it('passes the value through untouched when no schema is resolvable', () => {
    const pipe = new ZodValidationPipe();

    expect(
      pipe.transform({ anything: true }, { metatype: String } as unknown as ArgumentMetadata),
    ).toEqual({ anything: true });
  });
});
