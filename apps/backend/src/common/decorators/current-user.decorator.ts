import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '@prisma/client';

export type JwtPayload = {
  sub: string;
  email: string;
  role: string;
  isTwoFAEnabled: boolean;
  isTwoFAAuthenticated?: boolean;
};

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): User => {
  const request = ctx.switchToHttp().getRequest<{ user: User }>();
  return request.user;
});
