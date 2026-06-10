import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { AppConfig } from '../../../config/configuration';
import { JwtPayload } from '../../../common/decorators/current-user.decorator';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService<AppConfig, true>,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // Verify with the public key when configured; fall back to the private key.
      secretOrKey:
        config.get('JWT_PUBLIC_KEY', { infer: true }) ??
        config.get('JWT_ACCESS_SECRET', { infer: true }),
      algorithms: ['RS256'],
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('User not found');
    if (user.isBanned) throw new UnauthorizedException('Account suspended');
    // The per-session "2FA completed" state lives in the access token, not the DB,
    // so it must be sourced from the payload (the DB column is only a default).
    return { ...user, isTwoFAAuthenticated: payload.isTwoFAAuthenticated ?? false };
  }
}
