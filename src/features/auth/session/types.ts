import type { ApiSessionAdapter } from '../../../api/client.ts';

export type SessionPhase = 'booting' | 'anonymous' | 'authenticated' | 'refreshing' |
  'recoverable' | 'reauthRequired' | 'signingOut' | 'switching';

export type SessionReason = 'offline' | 'storage' | 'local-invalidation' | 'damaged' | 'unsupported-version' |
  'installation-mismatch' | 'scope-mismatch' | 'expired' | 'refresh-uncertain' |
  'rejected' | 'account-mismatch' | 'profile-unavailable' | 'configuration' | 'cancelled-before-send';

export type AccessStamp = { generation: number; accessVersion: number };
export type SessionSnapshot = AccessStamp & {
  phase: SessionPhase;
  reason?: SessionReason;
  userId: string | null;
  profilePending: boolean;
};

export type RefreshResult =
  | { outcome: 'refreshed'; access: AccessStamp }
  | { outcome: 'superseded' | 'unavailable' }
  | { outcome: 'recoverable' | 'reauthRequired'; reason: SessionReason };

export type UnauthorizedRequest = Parameters<NonNullable<ApiSessionAdapter['onUnauthorized']>>[0];
