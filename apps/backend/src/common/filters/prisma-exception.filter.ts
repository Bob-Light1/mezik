import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { Prisma } from '@prisma/client';

/**
 * Maps Prisma database errors to appropriate HTTP responses.
 * P2002 = unique constraint → 409 Conflict
 * P2025 = record not found → 404 Not Found
 * P2003 = foreign key violation → 422 Unprocessable Entity
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const { statusCode, message } = this.mapPrismaError(exception);

    response.status(statusCode).json({
      statusCode,
      error: HttpStatus[statusCode],
      message,
      timestamp: new Date().toISOString(),
    });
  }

  private mapPrismaError(exception: Prisma.PrismaClientKnownRequestError): {
    statusCode: number;
    message: string;
  } {
    switch (exception.code) {
      case 'P2002': {
        const fields = (exception.meta?.target as string[])?.join(', ') ?? 'field';
        return { statusCode: 409, message: `Duplicate value on ${fields}` };
      }
      case 'P2025':
        return { statusCode: 404, message: 'Record not found' };
      case 'P2003':
        return { statusCode: 422, message: 'Related record not found' };
      case 'P2014':
        return { statusCode: 422, message: 'Relation violation' };
      default:
        return { statusCode: 500, message: 'Database error' };
    }
  }
}
