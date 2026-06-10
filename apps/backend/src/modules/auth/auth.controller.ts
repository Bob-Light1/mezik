import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  RegisterDto,
  RegisterSchema,
  LoginDto,
  LoginSchema,
  Verify2FADto,
  Verify2FASchema,
  VerifyEmailDto,
  VerifyEmailSchema,
} from './dto/auth.dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { User } from '@prisma/client';
import { GoogleUser } from './strategies/google.strategy';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ── Registration & Login ─────────────────────────────────────────────────

  @Public()
  @Post('register')
  @Throttle({ default: { ttl: 900_000, limit: 5 } })
  register(@Body(new ZodValidationPipe(RegisterSchema)) dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 900_000, limit: 10 } })
  verifyEmail(@Body(new ZodValidationPipe(VerifyEmailSchema)) dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 900_000, limit: 5 } })
  login(@Body(new ZodValidationPipe(LoginSchema)) dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, req.ip, req.headers['user-agent']);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt-refresh'))
  refresh(@Req() req: Request) {
    const user = req.user as { sub: string; sessionId: string; refreshToken: string };
    return this.authService.refresh(user.sub, user.sessionId, user.refreshToken);
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  logout(@Req() req: Request) {
    // sessionId is embedded in the refresh token; for logout we accept it from body
    const sessionId = (req.body as { sessionId?: string }).sessionId;
    if (!sessionId) return { message: 'Logged out' };
    return this.authService.logout(sessionId);
  }

  // ── Two-Factor Authentication ────────────────────────────────────────────

  @ApiBearerAuth()
  @Post('2fa/setup')
  @UseGuards(JwtAuthGuard)
  setup2FA(@CurrentUser() user: User) {
    return this.authService.setup2FA(user.id);
  }

  @ApiBearerAuth()
  @Post('2fa/enable')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  enable2FA(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(Verify2FASchema)) dto: Verify2FADto,
  ) {
    return this.authService.enable2FA(user.id, dto.totpCode);
  }

  @ApiBearerAuth()
  @Post('2fa/disable')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  disable2FA(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(Verify2FASchema)) dto: Verify2FADto,
  ) {
    return this.authService.disable2FA(user.id, dto.totpCode);
  }

  @Public()
  @Post('2fa/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 900_000, limit: 10 } })
  verify2FA(@Body() body: { userId: string; totpCode: string }, @Req() req: Request) {
    return this.authService.verify2FA(
      body.userId,
      body.totpCode,
      req.ip,
      req.headers['user-agent'],
    );
  }

  // ── Google OAuth2 ────────────────────────────────────────────────────────

  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {
    // Passport redirects to Google — no body needed
  }

  @Public()
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const tokens = await this.authService.googleLogin(
      req.user as GoogleUser,
      req.ip,
      req.headers['user-agent'],
    );
    // Redirect frontend with tokens in query string (use httpOnly cookies in production)
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
    res.redirect(
      `${frontendUrl}/auth/callback?accessToken=${tokens.accessToken}&refreshToken=${tokens.refreshToken}`,
    );
  }
}
