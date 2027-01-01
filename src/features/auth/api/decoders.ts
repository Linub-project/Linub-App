import { ApiError } from '../../../api/errors.ts';
import { isRefreshToken } from '../validation/authValidation.ts';
import type { MeResponse, MobileSessionResponse } from './types.ts';

export function parseUtcInstant(input: unknown): number | undefined {
  if (typeof input !== 'string') return undefined;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?Z$/.exec(input);
  if (!match || match[0] !== input) return undefined;
  const iso = match[1] + '.' + (match[2] ?? '').slice(0, 3).padEnd(3, '0') + 'Z';
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? ms : undefined;
}

function isCompactJwt(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 8192) return false;
  const segments = value.split('.');
  return segments.length === 3 && segments.every(part => part.length > 0 && !/[^A-Za-z0-9_-]/.test(part));
}

export function decodeSessionResponse(value: unknown): MobileSessionResponse {
  if (!value || typeof value !== 'object' || !('accessToken' in value) || !isCompactJwt(value.accessToken) ||
    !('refreshToken' in value) || !isRefreshToken(value.refreshToken) ||
    !('accessExpiresAt' in value) || typeof value.accessExpiresAt !== 'string' ||
    !('refreshExpiresAt' in value) || typeof value.refreshExpiresAt !== 'string') {
    throw new ApiError('format');
  }
  const access = parseUtcInstant(value.accessExpiresAt);
  const refresh = parseUtcInstant(value.refreshExpiresAt);
  if (access === undefined || refresh === undefined || access > refresh) throw new ApiError('format');
  return {
    accessToken: value.accessToken, refreshToken: value.refreshToken,
    accessExpiresAt: value.accessExpiresAt, refreshExpiresAt: value.refreshExpiresAt,
  };
}

function nullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export function decodeMeResponse(value: unknown): MeResponse {
  if (!value || typeof value !== 'object' ||
    !('userId' in value) || typeof value.userId !== 'number' || !Number.isSafeInteger(value.userId) || value.userId <= 0 ||
    !('nickname' in value) || typeof value.nickname !== 'string' ||
    !('role' in value) || (value.role !== 'USER' && value.role !== 'ADMIN') ||
    !('certificated' in value) || (value.certificated !== null && typeof value.certificated !== 'boolean') ||
    !('profileUrl' in value) || !nullableString(value.profileUrl) ||
    !('email' in value) || typeof value.email !== 'string' ||
    !('introduce' in value) || !nullableString(value.introduce)) {
    throw new ApiError('format');
  }
  return {
    userId: value.userId, nickname: value.nickname, role: value.role, certificated: value.certificated,
    profileUrl: value.profileUrl, email: value.email, introduce: value.introduce,
  };
}
