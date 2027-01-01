import type { ApiRequestOptions, createApiClient } from '../../../api/client.ts';
import { ApiError } from '../../../api/errors.ts';
import type { JsonValue } from '../../../api/serialization.ts';
import { isEmailInput, isLoginInput, isRefreshToken, isSignupEmailVerification, isSignupInput } from '../validation/authValidation.ts';
import { decodeMeResponse, decodeSessionResponse } from './decoders.ts';
import type { MobileLoginRequest, MobileLogoutRequest, MobileRefreshRequest, MobileSignupRequest,
  SignupEmailSendRequest, SignupEmailVerifyRequest } from './types.ts';

type Client = ReturnType<typeof createApiClient>;
type DispatchOptions = Pick<ApiRequestOptions, 'signal' | 'onDispatch'>;
const mobile = '/api/v1/auth/mobile';

function requireInput(valid: boolean) {
  if (!valid) throw new ApiError('input');
}

export function createAuthApi(client: Client) {
  const post = { method: 'POST', auth: 'public' } as const;
  async function result<T>(path: string, options: ApiRequestOptions<T>): Promise<T> {
    const value = await client.request(path, options);
    if (value === undefined) throw new ApiError('format', { status: options.expectedStatus });
    return value;
  }

  async function empty(path: string, body: JsonValue, status: number, signal?: AbortSignal, timeoutMs?: number) {
    const value = await client.request(path, {
      ...post, body, expectedStatus: status, signal, timeoutMs, response: 'text',
    });
    if (value !== undefined) throw new ApiError('format', { status });
  }

  return {
    async login(input: MobileLoginRequest, signal?: AbortSignal) {
      requireInput(isLoginInput(input));
      return result(mobile + '/login', { ...post, body: { email: input.email, password: input.password },
        signal, expectedStatus: 200, decode: decodeSessionResponse });
    },
    async refresh(input: MobileRefreshRequest, { signal, onDispatch }: DispatchOptions = {}) {
      requireInput(isRefreshToken(input.refreshToken));
      return result(mobile + '/refresh', { ...post, signal, onDispatch, body: { refreshToken: input.refreshToken },
        expectedStatus: 200, decode: decodeSessionResponse });
    },
    async logout(input: MobileLogoutRequest, signal?: AbortSignal) {
      requireInput(isRefreshToken(input.refreshToken));
      return empty(mobile + '/logout', { refreshToken: input.refreshToken }, 204, signal, 4_000);
    },
    async signup(input: MobileSignupRequest, signal?: AbortSignal) {
      requireInput(isSignupInput(input));
      const { email, password, confirmPassword, nickname, verificationCode } = input;
      return empty(mobile + '/signup', { email, password, confirmPassword, nickname, verificationCode }, 201, signal);
    },
    async sendSignupEmail(input: SignupEmailSendRequest, signal?: AbortSignal) {
      requireInput(isEmailInput(input.email));
      return empty('/api/v1/email/send/signup', { email: input.email }, 200, signal);
    },
    async verifySignupEmail(input: SignupEmailVerifyRequest, signal?: AbortSignal) {
      requireInput(isSignupEmailVerification(input));
      const { email, code, purpose } = input;
      return empty('/api/v1/email/verify', { email, code, purpose }, 200, signal);
    },
    async me(signal?: AbortSignal) {
      return result('/api/v1/users/me', { auth: 'required', replay: 'safe-read', signal,
        expectedStatus: 200, decode: decodeMeResponse });
    },
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;
