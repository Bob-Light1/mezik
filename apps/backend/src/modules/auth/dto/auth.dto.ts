import {
  RegisterSchema,
  RegisterInput,
  LoginSchema,
  LoginInput,
  RefreshTokenSchema,
  RefreshTokenInput,
  Verify2FASchema,
  Verify2FAInput,
  VerifyEmailSchema,
  VerifyEmailInput,
} from '@mezik/validation';

// Schemas live in @mezik/validation (shared with the frontend). Each DTO keeps a
// thin Nest wrapper: the interface merges the inferred input type so the class is
// usable as a type, and `static schema` feeds the global ZodValidationPipe.
export { RegisterSchema, LoginSchema, RefreshTokenSchema, Verify2FASchema, VerifyEmailSchema };

export interface RegisterDto extends RegisterInput {}
export class RegisterDto {
  static schema = RegisterSchema;
}

export interface LoginDto extends LoginInput {}
export class LoginDto {
  static schema = LoginSchema;
}

export interface RefreshTokenDto extends RefreshTokenInput {}
export class RefreshTokenDto {
  static schema = RefreshTokenSchema;
}

export interface Verify2FADto extends Verify2FAInput {}
export class Verify2FADto {
  static schema = Verify2FASchema;
}

export interface VerifyEmailDto extends VerifyEmailInput {}
export class VerifyEmailDto {
  static schema = VerifyEmailSchema;
}
