import type { PublicUser } from '@mezik/types';
import type {
  RegisterInput,
  LoginInput,
  Verify2FAInput,
  VerifyEmailInput,
} from '@mezik/validation';
import { apiFetch } from './client';

/** Successful authentication payload returned by login/register. */
export interface AuthSession {
  accessToken: string;
  user: PublicUser;
}

/**
 * Authentication endpoints. All request bodies are typed by the shared Zod
 * schema inputs from `@mezik/validation`, guaranteeing the frontend and backend
 * agree on the contract at compile time.
 */
export const authApi = {
  register: (input: RegisterInput) =>
    apiFetch<AuthSession>('/auth/register', { method: 'POST', json: input, anonymous: true }),

  login: (input: LoginInput) =>
    apiFetch<AuthSession>('/auth/login', { method: 'POST', json: input, anonymous: true }),

  verifyEmail: (input: VerifyEmailInput) =>
    apiFetch<void>('/auth/verify-email', { method: 'POST', json: input, anonymous: true }),

  verifyTwoFactor: (input: Verify2FAInput) =>
    apiFetch<AuthSession>('/auth/2fa/verify', { method: 'POST', json: input }),

  logout: () => apiFetch<void>('/auth/logout', { method: 'POST' }),

  // The current-user endpoint lives under the users controller (`/users/me`);
  // there is no `/auth/me` route on the backend.
  me: () => apiFetch<PublicUser>('/users/me'),

  /** Begins TOTP enrolment: returns the base32 secret and a QR-code data URL. */
  setup2FA: () => apiFetch<TwoFASetup>('/auth/2fa/setup', { method: 'POST' }),

  /** Confirms enrolment with a 6-digit code; 2FA becomes active. */
  enable2FA: (input: Verify2FAInput) =>
    apiFetch<{ message: string }>('/auth/2fa/enable', { method: 'POST', json: input }),

  /** Turns 2FA off, gated by a current 6-digit code. */
  disable2FA: (input: Verify2FAInput) =>
    apiFetch<{ message: string }>('/auth/2fa/disable', { method: 'POST', json: input }),
};

/** Payload returned by `POST /auth/2fa/setup` to drive the enrolment UI. */
export interface TwoFASetup {
  secret: string;
  qrCode: string;
}
