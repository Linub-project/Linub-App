import type { MobileLoginRequest, MobileSignupRequest, SignupEmailVerifyRequest } from '../api/types.ts';

export function isRefreshToken(value: unknown): value is string {
  return typeof value === 'string' && value.length === 43 && !/[^A-Za-z0-9_-]/.test(value);
}

export function isEmailInput(value: string) {
  // Leave the complete Bean Validation email grammar and domain checks to the server.
  return value.trim().length > 0 && value.length <= 254 && value.indexOf('@') > 0 && !value.endsWith('@');
}

export function isLoginInput({ email, password }: MobileLoginRequest) {
  return isEmailInput(email) && password.trim().length > 0 && password.length <= 128;
}

export function isVerificationCode(value: string) {
  return value.length === 6 && !/[^0-9]/.test(value);
}

export function isSignupPassword(password: string) {
  return password.length >= 8 && password.length <= 20 &&
    !/[^a-zA-Z0-9@$!%*?&]/.test(password) && /[a-zA-Z]/.test(password) && /[0-9]/.test(password) &&
    /[@$!%*?&]/.test(password);
}

export function isSignupNickname(nickname: string) {
  return nickname.length >= 2 && nickname.length <= 20 && nickname.trim().length > 0 &&
    !/[^가-힣a-zA-Z0-9 ]/.test(nickname);
}

export function isSignupInput({ email, password, confirmPassword, nickname, verificationCode }: MobileSignupRequest) {
  return isEmailInput(email) && isSignupPassword(password) && confirmPassword === password &&
    isSignupNickname(nickname) && isVerificationCode(verificationCode);
}

export function isSignupEmailVerification({ email, code, purpose }: SignupEmailVerifyRequest) {
  return isEmailInput(email) && isVerificationCode(code) && purpose === 'REGISTER';
}
