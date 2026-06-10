import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Runs the JWT strategy but never rejects the request. When a valid Bearer
 * token is present, `req.user` is populated; otherwise it stays undefined.
 *
 * Used for endpoints with different behaviour for authenticated vs anonymous
 * callers (e.g. song streaming: full audio for members, 30s preview for guests).
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = unknown>(_err: unknown, user: TUser): TUser {
    return user || (undefined as TUser);
  }
}
