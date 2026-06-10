import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';

type TwoFAUser = {
  role: Role | string;
  isTwoFAEnabled: boolean;
  isTwoFAAuthenticated?: boolean;
};

/**
 * Enforces the two-factor policy (§6.1): mandatory for admins, and — for any
 * user who has 2FA enabled — the TOTP step must have been completed in the
 * current session (the `isTwoFAAuthenticated` flag carried by the access token).
 *
 * Must run after JwtAuthGuard so `request.user` is populated.
 */
@Injectable()
export class TwoFAGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: TwoFAUser }>();
    const user = request.user;

    // No authenticated user (e.g. public route) — nothing to enforce.
    if (!user) return true;

    // 2FA is mandatory for administrators: block until it is set up.
    if (user.role === Role.ADMIN && !user.isTwoFAEnabled) {
      throw new ForbiddenException(
        'Administrators must enable two-factor authentication before accessing this resource',
      );
    }

    // For anyone with 2FA enabled, the access token must reflect a completed TOTP step.
    if (user.isTwoFAEnabled && !user.isTwoFAAuthenticated) {
      throw new ForbiddenException('Two-factor authentication required');
    }

    return true;
  }
}
