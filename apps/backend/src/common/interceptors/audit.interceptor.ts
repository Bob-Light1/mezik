import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { Request } from 'express';
import { Role, User } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/**
 * Persists an AuditLog entry for every successful state-changing action
 * performed by an ADMIN user (§6.4 — audit logs with IP and user-agent).
 *
 * Writes happen after the handler resolves and are fire-and-forget so they
 * never block or fail the response. Read endpoints and non-admin callers are
 * ignored to keep the log focused on privileged mutations.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly prisma: PrismaService,
    @InjectPinoLogger(AuditInterceptor.name) private readonly logger: PinoLogger,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const req = context.switchToHttp().getRequest<Request & { user?: User }>();

    if (!MUTATING_METHODS.has(req.method)) return next.handle();

    const user = req.user;
    if (!user || user.role !== Role.ADMIN) return next.handle();

    const action = `${req.method} ${req.route?.path ?? req.originalUrl}`;
    const params = (req.params ?? {}) as Record<string, string>;
    const controller = context
      .getClass()
      .name.replace(/Controller$/, '')
      .toLowerCase();
    const entityId = params.id ?? params.songId ?? null;

    return next.handle().pipe(
      tap(() => {
        void this.prisma.auditLog
          .create({
            data: {
              userId: user.id,
              action,
              entity: controller || null,
              entityId,
              metadata: Object.keys(params).length ? params : undefined,
              ip: req.ip ?? null,
              userAgent: req.headers['user-agent'] ?? null,
            },
          })
          .catch((err) => this.logger.error({ err, action }, 'Failed to write audit log'));
      }),
    );
  }
}
