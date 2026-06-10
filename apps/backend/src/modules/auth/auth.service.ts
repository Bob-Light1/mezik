import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as bcrypt from 'bcrypt';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { PrismaService } from '../../prisma/prisma.service';
import { AppConfig } from '../../config/configuration';
import { QUEUES, JOBS } from '../../common/constants/queues';
import { JwtPayload } from '../../common/decorators/current-user.decorator';
import { GoogleUser } from './strategies/google.strategy';
import { RegisterDto, LoginDto } from './dto/auth.dto';

const BCRYPT_ROUNDS = 12;
const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService<AppConfig, true>,
    @InjectQueue(QUEUES.NOTIFICATIONS) private readonly notificationsQueue: Queue,
  ) {}

  /**
   * Registers a new user, hashes their password, enqueues a verification email.
   */
  async register(dto: RegisterDto) {
    const [byEmail, byUsername] = await Promise.all([
      this.prisma.user.findUnique({ where: { email: dto.email } }),
      this.prisma.user.findUnique({ where: { username: dto.username } }),
    ]);
    if (byEmail) throw new ConflictException('Email already in use');
    if (byUsername) throw new ConflictException('Username already taken');

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        username: dto.username,
        passwordHash,
        displayName: dto.displayName,
      },
    });

    const verifyToken = this.jwtService.sign(
      { sub: user.id, purpose: 'email-verify' },
      { secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }), expiresIn: '24h' },
    );
    const verifyUrl = `${this.config.get('FRONTEND_URL', { infer: true })}/auth/verify-email?token=${verifyToken}`;

    await this.notificationsQueue.add(JOBS.SEND_EMAIL, {
      to: user.email,
      subject: 'Welcome to mezik — verify your email',
      html: `<h1>Welcome to mezik, ${user.displayName ?? user.username}!</h1><p>Please confirm your email address to activate your account:</p><p><a href="${verifyUrl}">Verify my email</a></p><p>This link expires in 24 hours. If you did not create this account, you can ignore this message.</p><p>The mezik team</p>`,
    });

    return { message: 'Registration successful. Please verify your email.' };
  }

  /**
   * Verifies an email-verification token and marks the account as verified.
   */
  async verifyEmail(token: string) {
    let payload: { sub: string; purpose?: string };
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
      });
    } catch {
      throw new BadRequestException('Invalid or expired verification token');
    }
    if (payload.purpose !== 'email-verify') {
      throw new BadRequestException('Invalid verification token');
    }

    await this.prisma.user.update({
      where: { id: payload.sub },
      data: { isEmailVerified: true },
    });
    return { message: 'Email verified successfully' };
  }

  /**
   * Validates credentials and, if 2FA is enabled, requires TOTP verification.
   * Returns access + refresh token pair on success.
   */
  async login(dto: LoginDto, ip?: string, userAgent?: string) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) throw new UnauthorizedException('Invalid credentials');

    if (user.isBanned) throw new UnauthorizedException('Account suspended');

    if (user.isTwoFAEnabled) {
      if (!dto.totpCode) {
        // Signal client that 2FA is needed without revealing which step failed
        return { requires2FA: true, userId: user.id };
      }
      const valid = speakeasy.totp.verify({
        secret: user.twoFASecret ?? '',
        encoding: 'base32',
        token: dto.totpCode,
        window: 1,
      });
      if (!valid) throw new UnauthorizedException('Invalid 2FA code');
    }

    // Reaching here means the second factor (if enabled) was satisfied this request.
    return this.issueTokenPair(
      user.id,
      user.email,
      user.role,
      user.isTwoFAEnabled,
      ip,
      userAgent,
      user.isTwoFAEnabled,
    );
  }

  /**
   * Validates a 2FA code for users who started a login but need the second factor.
   */
  async verify2FA(userId: string, totpCode: string, ip?: string, userAgent?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isTwoFAEnabled)
      throw new NotFoundException('User not found or 2FA not enabled');

    const valid = speakeasy.totp.verify({
      secret: user.twoFASecret ?? '',
      encoding: 'base32',
      token: totpCode,
      window: 1,
    });
    if (!valid) throw new UnauthorizedException('Invalid 2FA code');

    return this.issueTokenPair(user.id, user.email, user.role, true, ip, userAgent, true);
  }

  /**
   * Rotates the refresh token: invalidates the existing session and creates a new one.
   */
  async refresh(userId: string, sessionId: string, rawRefreshToken: string) {
    const session = await this.prisma.session.findFirst({
      where: { id: sessionId, userId, expiresAt: { gt: new Date() } },
    });
    if (!session) throw new UnauthorizedException('Session expired or invalid');

    const tokenValid = await bcrypt.compare(rawRefreshToken, session.refreshTokenHash);
    if (!tokenValid) throw new UnauthorizedException('Invalid refresh token');

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });

    // Rotate: delete old session and issue new pair atomically
    await this.prisma.session.delete({ where: { id: sessionId } });
    return this.issueTokenPair(
      user.id,
      user.email,
      user.role,
      user.isTwoFAEnabled,
      session.ip ?? undefined,
      session.userAgent ?? undefined,
    );
  }

  /**
   * Invalidates a specific session (logout from current device).
   */
  async logout(sessionId: string) {
    await this.prisma.session.deleteMany({ where: { id: sessionId } });
    return { message: 'Logged out successfully' };
  }

  /**
   * Generates a TOTP secret and returns the QR code data URL for authenticator apps.
   */
  async setup2FA(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.isTwoFAEnabled) throw new BadRequestException('2FA is already enabled');

    const secret = speakeasy.generateSecret({
      name: `mezik:${user.email}`,
      length: 20,
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFASecret: secret.base32 },
    });

    const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url ?? '');
    return { secret: secret.base32, qrCode: qrCodeDataUrl };
  }

  /**
   * Confirms the TOTP setup by verifying a code from the authenticator app.
   */
  async enable2FA(userId: string, totpCode: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.twoFASecret) throw new BadRequestException('Run 2FA setup first');

    const valid = speakeasy.totp.verify({
      secret: user.twoFASecret,
      encoding: 'base32',
      token: totpCode,
      window: 1,
    });
    if (!valid) throw new UnauthorizedException('Invalid 2FA code');

    await this.prisma.user.update({
      where: { id: userId },
      data: { isTwoFAEnabled: true },
    });
    return { message: '2FA enabled successfully' };
  }

  /**
   * Disables 2FA after verifying the current TOTP code.
   */
  async disable2FA(userId: string, totpCode: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.isTwoFAEnabled) throw new BadRequestException('2FA is not enabled');

    const valid = speakeasy.totp.verify({
      secret: user.twoFASecret ?? '',
      encoding: 'base32',
      token: totpCode,
      window: 1,
    });
    if (!valid) throw new UnauthorizedException('Invalid 2FA code');

    await this.prisma.user.update({
      where: { id: userId },
      data: { isTwoFAEnabled: false, twoFASecret: null },
    });
    return { message: '2FA disabled successfully' };
  }

  /**
   * Finds or creates a user from Google OAuth2 profile data.
   */
  async googleLogin(googleUser: GoogleUser, ip?: string, userAgent?: string) {
    let user = await this.prisma.user.findUnique({ where: { email: googleUser.email } });

    if (!user) {
      // Generate unique username from email prefix
      const baseUsername = googleUser.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_');
      let username = baseUsername;
      let suffix = 1;
      while (await this.prisma.user.findUnique({ where: { username } })) {
        username = `${baseUsername}${suffix++}`;
      }

      user = await this.prisma.user.create({
        data: {
          email: googleUser.email,
          username,
          displayName: googleUser.displayName,
          avatarUrl: googleUser.avatarUrl,
          isEmailVerified: true,
        },
      });
    }

    return this.issueTokenPair(user.id, user.email, user.role, user.isTwoFAEnabled, ip, userAgent);
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  private async issueTokenPair(
    userId: string,
    email: string,
    role: string,
    isTwoFAEnabled: boolean,
    ip?: string,
    userAgent?: string,
    isTwoFAAuthenticated = false,
  ) {
    const payload: JwtPayload = {
      sub: userId,
      email,
      role,
      isTwoFAEnabled,
      isTwoFAAuthenticated,
    };

    const accessToken = this.jwtService.sign(payload, {
      algorithm: 'RS256',
      expiresIn: ACCESS_TOKEN_TTL,
    });

    // Generate opaque refresh token and store its bcrypt hash
    const rawRefreshToken = crypto.randomUUID() + crypto.randomUUID();
    const refreshTokenHash = await bcrypt.hash(rawRefreshToken, BCRYPT_ROUNDS);

    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);

    // Wrap in signed JWT so session ID travels with the token
    const session = await this.prisma.session.create({
      data: { userId, refreshTokenHash, expiresAt, ip, userAgent },
    });

    const refreshToken = this.jwtService.sign(
      { sub: userId, sessionId: session.id },
      {
        secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
        expiresIn: REFRESH_TOKEN_TTL_SECONDS,
      },
    );

    return { accessToken, refreshToken, expiresIn: 900 };
  }
}
