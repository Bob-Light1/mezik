import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { ZodType, ZodError } from 'zod';

/**
 * Global validation pipe that reads a static `schema: ZodType` property from
 * DTO classes and validates the incoming value against it.
 *
 * Usage in controllers:
 *   @Body() dto: CreateSongDto   ← DTO class must have static schema property
 *
 * Can also be used inline:
 *   @Body(new ZodValidationPipe(mySchema)) dto: MyDto
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema?: ZodType) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    // Resolve schema: explicit constructor arg takes priority, then DTO class static property
    const schema: ZodType | undefined =
      this.schema ?? (metadata.metatype as { schema?: ZodType } | undefined)?.schema;

    if (!schema) return value;

    const result = schema.safeParse(value);

    if (!result.success) {
      const errors = (result.error as ZodError).errors.map(
        (e) => `${e.path.join('.') || 'value'}: ${e.message}`,
      );
      throw new BadRequestException({
        statusCode: 400,
        error: 'Validation Error',
        message: errors,
      });
    }

    return result.data;
  }
}
