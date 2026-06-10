import {
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as speakeasy from 'speakeasy';
import { AuthService } from './auth.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';
import { JOBS } from '../../common/constants/queues';

jest.mock('bcrypt', () => ({ hash: jest.fn(), compare: jest.fn() }));
jest.mock('speakeasy', () => ({
  totp: { verify: jest.fn() },
  generateSecret: jest.fn(),
}));
jest.mock('qrcode', () => ({ toDataURL: jest.fn().mockResolvedValue('data:image/png;base64,QR') }));

const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;
const mockedTotpVerify = speakeasy.totp.verify as jest.Mock;

describe('AuthService', () => {
  let service: AuthService;
  let prisma: MockPrisma;
  let jwtService: { sign: jest.Mock; verifyAsync: jest.Mock };
  let config: { get: jest.Mock };
  let notificationsQueue: { add: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma = createPrismaMock();
    jwtService = { sign: jest.fn().mockReturnValue('signed.jwt'), verifyAsync: jest.fn() };
    config = { get: jest.fn().mockReturnValue('test-value') };
    notificationsQueue = { add: jest.fn().mockResolvedValue(undefined) };
    service = new AuthService(
      prisma,
      jwtService as never,
      config as never,
      notificationsQueue as never,
    );
  });

  describe('register', () => {
    const dto = {
      email: 'new@user.io',
      username: 'newuser',
      password: 'Sup3rSecret!',
      displayName: 'New User',
    };

    it('rejects a duplicate email', async () => {
      prisma.user.findUnique.mockResolvedValueOnce({ id: 'existing' } as never); // byEmail
      prisma.user.findUnique.mockResolvedValueOnce(null); // byUsername

      await expect(service.register(dto)).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it('rejects a duplicate username', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(null); // byEmail
      prisma.user.findUnique.mockResolvedValueOnce({ id: 'existing' } as never); // byUsername

      await expect(service.register(dto)).rejects.toBeInstanceOf(ConflictException);
    });

    it('hashes the password, creates the user and enqueues a verification email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      mockedBcrypt.hash.mockResolvedValue('hashed-pw' as never);
      prisma.user.create.mockResolvedValue({
        id: 'u1',
        email: dto.email,
        username: dto.username,
        displayName: dto.displayName,
      } as never);

      const result = await service.register(dto);

      expect(mockedBcrypt.hash).toHaveBeenCalledWith(dto.password, 12);
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ passwordHash: 'hashed-pw' }) }),
      );
      expect(notificationsQueue.add).toHaveBeenCalledWith(
        JOBS.SEND_EMAIL,
        expect.objectContaining({ to: dto.email }),
      );
      expect(result).toEqual({ message: 'Registration successful. Please verify your email.' });
    });
  });

  describe('login', () => {
    const baseUser = {
      id: 'u1',
      email: 'a@b.c',
      role: 'LISTENER',
      passwordHash: 'hash',
      isBanned: false,
      isTwoFAEnabled: false,
      twoFASecret: null,
    };

    it('rejects unknown email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.login({ email: 'a@b.c', password: 'x' })).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects a wrong password', async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser as never);
      mockedBcrypt.compare.mockResolvedValue(false as never);

      await expect(service.login({ email: 'a@b.c', password: 'bad' })).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects a banned account even with valid credentials', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...baseUser, isBanned: true } as never);
      mockedBcrypt.compare.mockResolvedValue(true as never);

      await expect(service.login({ email: 'a@b.c', password: 'ok' })).rejects.toThrow(
        'Account suspended',
      );
    });

    it('signals that 2FA is required without issuing tokens', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...baseUser, isTwoFAEnabled: true } as never);
      mockedBcrypt.compare.mockResolvedValue(true as never);

      const result = await service.login({ email: 'a@b.c', password: 'ok' });

      expect(result).toEqual({ requires2FA: true, userId: 'u1' });
      expect(prisma.session.create).not.toHaveBeenCalled();
    });

    it('issues an access + refresh token pair on success', async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser as never);
      mockedBcrypt.compare.mockResolvedValue(true as never);
      mockedBcrypt.hash.mockResolvedValue('refresh-hash' as never);
      prisma.session.create.mockResolvedValue({ id: 'sess1' } as never);

      const result = await service.login({ email: 'a@b.c', password: 'ok' }, '1.2.3.4', 'jest');

      expect(prisma.session.create).toHaveBeenCalled();
      expect(result).toEqual({
        accessToken: 'signed.jwt',
        refreshToken: 'signed.jwt',
        expiresIn: 900,
      });
    });
  });

  describe('verify2FA', () => {
    it('throws NotFound when the user has no 2FA enabled', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', isTwoFAEnabled: false } as never);

      await expect(service.verify2FA('u1', '000000')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects an invalid TOTP code', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        isTwoFAEnabled: true,
        twoFASecret: 'SECRET',
      } as never);
      mockedTotpVerify.mockReturnValue(false);

      await expect(service.verify2FA('u1', '111111')).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('issues tokens when the TOTP code is valid', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'a@b.c',
        role: 'LISTENER',
        isTwoFAEnabled: true,
        twoFASecret: 'SECRET',
      } as never);
      mockedTotpVerify.mockReturnValue(true);
      mockedBcrypt.hash.mockResolvedValue('refresh-hash' as never);
      prisma.session.create.mockResolvedValue({ id: 'sess1' } as never);

      const result = await service.verify2FA('u1', '123456');

      expect(result).toMatchObject({ accessToken: 'signed.jwt', expiresIn: 900 });
    });
  });

  describe('refresh', () => {
    it('rejects an expired or unknown session', async () => {
      prisma.session.findFirst.mockResolvedValue(null);

      await expect(service.refresh('u1', 'sess1', 'raw')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects a refresh token that does not match the stored hash', async () => {
      prisma.session.findFirst.mockResolvedValue({
        id: 'sess1',
        userId: 'u1',
        refreshTokenHash: 'stored',
      } as never);
      mockedBcrypt.compare.mockResolvedValue(false as never);

      await expect(service.refresh('u1', 'sess1', 'raw')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });

  describe('setup2FA', () => {
    it('rejects when 2FA is already enabled', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        id: 'u1',
        isTwoFAEnabled: true,
      } as never);

      await expect(service.setup2FA('u1')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('generates a secret and QR code on first setup', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        id: 'u1',
        email: 'a@b.c',
        isTwoFAEnabled: false,
      } as never);
      (speakeasy.generateSecret as jest.Mock).mockReturnValue({
        base32: 'BASE32SECRET',
        otpauth_url: 'otpauth://totp/mezik',
      });

      const result = await service.setup2FA('u1');

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { twoFASecret: 'BASE32SECRET' } }),
      );
      expect(result).toEqual({ secret: 'BASE32SECRET', qrCode: 'data:image/png;base64,QR' });
    });
  });

  describe('verifyEmail', () => {
    it('marks the account verified for a valid token', async () => {
      jwtService.verifyAsync.mockResolvedValue({ sub: 'u1', purpose: 'email-verify' });

      await expect(service.verifyEmail('tok')).resolves.toEqual({
        message: 'Email verified successfully',
      });
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'u1' }, data: { isEmailVerified: true } }),
      );
    });

    it('rejects a token with the wrong purpose', async () => {
      jwtService.verifyAsync.mockResolvedValue({ sub: 'u1', purpose: 'other' });

      await expect(service.verifyEmail('tok')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unverifiable token', async () => {
      jwtService.verifyAsync.mockRejectedValue(new Error('expired'));

      await expect(service.verifyEmail('tok')).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('refresh', () => {
    it('rotates the session and issues a new token pair', async () => {
      prisma.session.findFirst.mockResolvedValue({
        id: 'sess1',
        userId: 'u1',
        refreshTokenHash: 'stored',
        ip: '1.2.3.4',
        userAgent: 'jest',
      } as never);
      mockedBcrypt.compare.mockResolvedValue(true as never);
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        id: 'u1',
        email: 'a@b.c',
        role: 'LISTENER',
        isTwoFAEnabled: false,
      } as never);
      mockedBcrypt.hash.mockResolvedValue('new-hash' as never);
      prisma.session.create.mockResolvedValue({ id: 'sess2' } as never);

      const result = await service.refresh('u1', 'sess1', 'raw');

      expect(prisma.session.delete).toHaveBeenCalledWith({ where: { id: 'sess1' } });
      expect(result).toMatchObject({ accessToken: 'signed.jwt', expiresIn: 900 });
    });
  });

  describe('enable2FA / disable2FA', () => {
    it('enables 2FA after a valid code', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        id: 'u1',
        twoFASecret: 'SECRET',
      } as never);
      mockedTotpVerify.mockReturnValue(true);

      await expect(service.enable2FA('u1', '123456')).resolves.toEqual({
        message: '2FA enabled successfully',
      });
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isTwoFAEnabled: true } }),
      );
    });

    it('rejects enabling with an invalid code', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        id: 'u1',
        twoFASecret: 'SECRET',
      } as never);
      mockedTotpVerify.mockReturnValue(false);

      await expect(service.enable2FA('u1', '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('disables 2FA and clears the secret after a valid code', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue({
        id: 'u1',
        isTwoFAEnabled: true,
        twoFASecret: 'SECRET',
      } as never);
      mockedTotpVerify.mockReturnValue(true);

      await service.disable2FA('u1', '123456');

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isTwoFAEnabled: false, twoFASecret: null } }),
      );
    });
  });

  describe('googleLogin', () => {
    const googleUser = { email: 'g@user.io', displayName: 'G User', avatarUrl: 'http://a' };

    it('issues tokens for an existing user', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: googleUser.email,
        role: 'LISTENER',
        isTwoFAEnabled: false,
      } as never);
      mockedBcrypt.hash.mockResolvedValue('hash' as never);
      prisma.session.create.mockResolvedValue({ id: 'sess1' } as never);

      const result = await service.googleLogin(googleUser as never);

      expect(prisma.user.create).not.toHaveBeenCalled();
      expect(result).toMatchObject({ accessToken: 'signed.jwt' });
    });

    it('provisions a new user with a derived unique username', async () => {
      prisma.user.findUnique.mockResolvedValue(null); // no user by email, username free
      prisma.user.create.mockResolvedValue({
        id: 'u2',
        email: googleUser.email,
        role: 'LISTENER',
        isTwoFAEnabled: false,
      } as never);
      mockedBcrypt.hash.mockResolvedValue('hash' as never);
      prisma.session.create.mockResolvedValue({ id: 'sess1' } as never);

      await service.googleLogin(googleUser as never);

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ email: googleUser.email, isEmailVerified: true }),
        }),
      );
    });
  });
});
