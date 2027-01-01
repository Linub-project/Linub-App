export type MobileLoginRequest = { email: string; password: string };
export type MobileSignupRequest = MobileLoginRequest & {
  confirmPassword: string;
  nickname: string;
  verificationCode: string;
};
export type MobileRefreshRequest = { refreshToken: string };
export type MobileLogoutRequest = { refreshToken: string };
export type SignupEmailSendRequest = { email: string };
export type SignupEmailVerifyRequest = SignupEmailSendRequest & { code: string; purpose: 'REGISTER' };

export type MobileSessionResponse = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
};

export type MeResponse = {
  userId: number;
  nickname: string;
  role: 'USER' | 'ADMIN';
  certificated: boolean | null;
  profileUrl: string | null;
  email: string;
  introduce: string | null;
};
