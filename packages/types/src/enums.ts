/**
 * Domain enums shared across the stack. Values mirror the Prisma schema exactly;
 * exported as `const` objects (runtime values for the frontend) paired with a
 * same-named type alias (compile-time union).
 */

export const Role = {
  LISTENER: 'LISTENER',
  ADMIN: 'ADMIN',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const DonationStatus = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
} as const;
export type DonationStatus = (typeof DonationStatus)[keyof typeof DonationStatus];

export const TranslationStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  DONE: 'DONE',
  FAILED: 'FAILED',
} as const;
export type TranslationStatus = (typeof TranslationStatus)[keyof typeof TranslationStatus];
