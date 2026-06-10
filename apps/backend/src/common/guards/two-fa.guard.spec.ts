import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { TwoFAGuard } from './two-fa.guard';

const contextWith = (user: unknown): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

describe('TwoFAGuard', () => {
  const guard = new TwoFAGuard();

  it('allows public routes with no authenticated user', () => {
    expect(guard.canActivate(contextWith(undefined))).toBe(true);
  });

  it('allows a plain listener without 2FA', () => {
    expect(guard.canActivate(contextWith({ role: Role.LISTENER, isTwoFAEnabled: false }))).toBe(
      true,
    );
  });

  it('blocks an admin who has not enabled 2FA', () => {
    expect(() =>
      guard.canActivate(contextWith({ role: Role.ADMIN, isTwoFAEnabled: false })),
    ).toThrow(ForbiddenException);
  });

  it('blocks a 2FA-enabled user whose session has not completed the TOTP step', () => {
    expect(() =>
      guard.canActivate(
        contextWith({ role: Role.LISTENER, isTwoFAEnabled: true, isTwoFAAuthenticated: false }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('allows a 2FA-enabled user who completed the TOTP step', () => {
    expect(
      guard.canActivate(
        contextWith({ role: Role.LISTENER, isTwoFAEnabled: true, isTwoFAAuthenticated: true }),
      ),
    ).toBe(true);
  });
});
