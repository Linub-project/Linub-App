import type { AppEnvironment } from '../../../config/environment.ts';
import { parseUtcInstant } from '../api/decoders.ts';
import { isRefreshToken } from '../validation/authValidation.ts';

export type SessionScope = Readonly<{ environment: AppEnvironment; origin: string }>;

export type StoredSessionRecord = SessionScope & {
  schemaVersion: 1;
  installationId: string;
  sessionRecordId: string;
  userId: string | null;
  refreshToken: string;
  refreshExpiresAt: string;
  refreshPending: boolean;
};

export function isLocalId(value: unknown): value is string {
  return typeof value === 'string' && value.length === 36 &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

type DecodeResult =
  | { status: 'ready'; record: StoredSessionRecord }
  | { status: 'missing' | 'damaged' | 'unsupported-version' | 'installation-mismatch' |
      'scope-mismatch' | 'expired' | 'pending' };

export function decodeStoredSession(
  raw: string | null, installationId: string, scope: SessionScope, now: number,
): DecodeResult {
  if (raw === null) return { status: 'missing' };
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return { status: 'damaged' }; }
  if (!value || typeof value !== 'object' || !('schemaVersion' in value) ||
    !Number.isInteger(value.schemaVersion)) return { status: 'damaged' };
  if (value.schemaVersion !== 1) return { status: 'unsupported-version' };
  if (!('installationId' in value) || !isLocalId(value.installationId) ||
    !('sessionRecordId' in value) || !isLocalId(value.sessionRecordId) ||
    !('environment' in value) || typeof value.environment !== 'string' ||
    !('origin' in value) || typeof value.origin !== 'string' ||
    !('userId' in value) || (value.userId !== null && (typeof value.userId !== 'string' ||
      !/^[1-9][0-9]{0,15}$/.test(value.userId) || String(Number(value.userId)) !== value.userId ||
      !Number.isSafeInteger(Number(value.userId)))) ||
    !('refreshToken' in value) || !isRefreshToken(value.refreshToken) ||
    !('refreshExpiresAt' in value) || typeof value.refreshExpiresAt !== 'string' ||
    !('refreshPending' in value) || typeof value.refreshPending !== 'boolean') {
    return { status: 'damaged' };
  }
  const expiresAt = parseUtcInstant(value.refreshExpiresAt);
  if (expiresAt === undefined) return { status: 'damaged' };
  if (value.installationId !== installationId) return { status: 'installation-mismatch' };
  if (value.environment !== scope.environment || value.origin !== scope.origin) return { status: 'scope-mismatch' };
  if (expiresAt <= now) return { status: 'expired' };
  if (value.refreshPending) return { status: 'pending' };

  return { status: 'ready', record: {
    ...scope, schemaVersion: 1, installationId, sessionRecordId: value.sessionRecordId, userId: value.userId,
    refreshToken: value.refreshToken, refreshExpiresAt: value.refreshExpiresAt, refreshPending: false,
  } };
}
