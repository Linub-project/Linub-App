import { ApiError } from '../../../api/errors.ts';
import type { AuthApi } from '../api/authApi.ts';
import { decodeSessionResponse, parseUtcInstant } from '../api/decoders.ts';
import type { MeResponse, MobileSessionResponse } from '../api/types.ts';
import { isLocalId, type StoredSessionRecord } from '../storage/sessionRecord.ts';
import type { SessionStorage } from '../storage/sessionStorage.ts';
import type { AccessStamp, RefreshResult, SessionPhase, SessionReason, SessionSnapshot, UnauthorizedRequest } from './types.ts';

type Options = {
  storage: SessionStorage;
  api: Pick<AuthApi, 'refresh' | 'logout'>;
  newId(): string;
  now?: () => number;
  isOnline?: () => boolean;
};

export function createSessionCoordinator({ storage, api, newId, now = Date.now, isOnline = () => true }: Options) {
  let generation = 0;
  let accessVersion = 0;
  let phase: SessionPhase = 'booting';
  let reason: SessionReason | undefined;
  let lifetime = new AbortController();
  let access: { token: string; expiresAt: number } | undefined;
  let record: StoredSessionRecord | undefined;
  let installationId: string | undefined;
  let verifiedUser: Readonly<MeResponse> | null = null;
  let loginAllowed = false;
  let restoring: Promise<SessionSnapshot> | undefined;
  let profileWrite: { generation: number; promise: Promise<boolean> } | undefined;
  let flight: { generation: number; promise: Promise<RefreshResult> } | undefined;

  const listeners = new Set<() => void>();
  let published = makeSnapshot();

  function makeSnapshot(): SessionSnapshot {
    return Object.freeze({
      phase, reason, generation, accessVersion, user: verifiedUser,
      userId: verifiedUser ? String(verifiedUser.userId) : null, profilePending: !!access && verifiedUser === null,
    });
  }

  function snapshot() { return published; }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  function transition(next: SessionPhase, why?: SessionReason, beforeNotify?: () => void) {
    phase = next;
    reason = why;
    const updated = makeSnapshot();
    if (Object.keys(updated).every(key =>
      updated[key as keyof SessionSnapshot] === published[key as keyof SessionSnapshot])) return;
    published = updated;
    beforeNotify?.();
    for (const listener of listeners) listener();
  }

  function endGeneration(next: SessionPhase, why?: SessionReason) {
    const previous = lifetime;
    generation++;
    accessVersion = 0;
    lifetime = new AbortController();
    access = undefined;
    record = undefined;
    installationId = undefined;
    verifiedUser = null;
    loginAllowed = false;
    transition(next, why, () => previous.abort());
    return generation;
  }

  function profileAccess() {
    return access ? { generation, accessVersion, accessToken: access.token, generationSignal: lifetime.signal } : null;
  }

  function getSession() {
    // Only the dedicated /me caller may use a credential that has not been bound to a verified user.
    return verifiedUser === null ? null : profileAccess();
  }

  function matches(stamp: AccessStamp) {
    return stamp.generation === generation && stamp.accessVersion === accessVersion && !!access;
  }

  function isAccessExpired(withinMs = 0) {
    return !access || access.expiresAt <= now() + withinMs;
  }

  function publishAccess(pair: MobileSessionResponse) {
    // The decoder has already validated this time. Do not derive identity from the JWT.
    access = { token: pair.accessToken, expiresAt: parseUtcInstant(pair.accessExpiresAt) ?? 0 };
    accessVersion++;
    transition(verifiedUser === null ? 'booting' : 'authenticated');
  }

  function restore(): Promise<SessionSnapshot> {
    if (restoring) return restoring;
    if (record || access || (phase !== 'booting' && !(phase === 'recoverable' && reason === 'storage'))) {
      return Promise.resolve(snapshot());
    }
    const current = generation;
    const task = storage.open().then(result => {
      if (generation !== current) return snapshot();
      switch (result.status) {
        case 'ready':
          installationId = result.installationId;
          record = result.record;
          transition('booting');
          break;
        case 'missing':
          installationId = result.installationId;
          transition('anonymous');
          break;
        case 'unavailable':
          transition('recoverable', 'storage');
          break;
        case 'invalidated':
          transition('reauthRequired', 'local-invalidation');
          break;
        case 'pending':
          transition('reauthRequired', 'refresh-uncertain');
          break;
        case 'damaged':
          void storage.invalidate();
          transition('reauthRequired', 'damaged');
          break;
        default:
          transition('reauthRequired', result.status);
      }
      return snapshot();
    }).finally(() => {
      if (restoring === task) restoring = undefined;
    });
    restoring = task;
    return task;
  }

  async function remoteLogout(refreshToken: string | undefined): Promise<'confirmed' | 'unconfirmed' | 'skipped'> {
    if (!refreshToken) return 'skipped';
    try {
      if (!isOnline()) return 'unconfirmed';
      await api.logout({ refreshToken });
      return 'confirmed';
    } catch {
      return 'unconfirmed';
    }
  }

  async function beginLogin(): Promise<number | null> {
    const previous = record?.refreshToken;
    const current = endGeneration('switching');
    const local = storage.invalidate();
    void remoteLogout(previous);
    if (await local !== 'cleared') {
      if (generation === current) transition('recoverable', 'local-invalidation');
      return null;
    }
    if (generation !== current) return null;
    const opened = await storage.open();
    if (generation !== current) return null;
    if (opened.status !== 'missing') {
      transition('recoverable', 'storage');
      return null;
    }
    installationId = opened.installationId;
    loginAllowed = true;
    return current;
  }

  function rejectLogin(attempt: number) {
    if (attempt === generation && loginAllowed) {
      loginAllowed = false;
      transition('anonymous');
    }
  }

  async function acceptLogin(attempt: number, response: MobileSessionResponse): Promise<boolean> {
    if (attempt !== generation || !loginAllowed || !installationId) return false;
    loginAllowed = false;
    let pair: MobileSessionResponse;
    try {
      pair = decodeSessionResponse(response);
    } catch {
      transition('anonymous');
      return false;
    }
    let sessionRecordId;
    try { sessionRecordId = newId(); } catch { /* Native identifier creation failed. */ }
    if (!isLocalId(sessionRecordId)) {
      transition('recoverable', 'storage');
      void remoteLogout(pair.refreshToken);
      return false;
    }
    if ((parseUtcInstant(pair.refreshExpiresAt) ?? 0) <= now()) {
      transition('reauthRequired', 'expired');
      void remoteLogout(pair.refreshToken);
      return false;
    }

    const next: StoredSessionRecord = { ...storage.scope, schemaVersion: 1, installationId, sessionRecordId,
      userId: null, refreshToken: pair.refreshToken, refreshExpiresAt: pair.refreshExpiresAt, refreshPending: false };
    const saved = await storage.write(next, () => attempt === generation);
    if (attempt !== generation) {
      void remoteLogout(pair.refreshToken);
      return false;
    }
    if (saved !== 'saved') {
      endGeneration('reauthRequired', 'storage');
      const invalidating = storage.invalidate();
      void remoteLogout(pair.refreshToken);
      await invalidating;
      return false;
    }
    record = next;
    publishAccess(pair);
    return true;
  }

  function confirmUser(stamp: AccessStamp, user: MeResponse): Promise<boolean> {
    if (!matches(stamp) || !record || flight?.generation === generation || profileWrite?.generation === generation ||
      !Number.isSafeInteger(user.userId) || user.userId <= 0) return Promise.resolve(false);
    const id = String(user.userId);
    const original = record;
    const current = generation;
    const task = Promise.resolve().then(async () => {
      if (!matches(stamp) || record !== original) return false;
      if (user.role !== 'USER' || (original.userId !== null && original.userId !== id)) {
        endGeneration('reauthRequired', 'account-mismatch');
        const invalidating = storage.invalidate();
        void remoteLogout(original.refreshToken);
        await invalidating;
        return false;
      }
      if (original.userId !== id) {
        const next = { ...original, userId: id };
        const result = await storage.write(next, () => matches(stamp) && record === original);
        if (!matches(stamp)) return false;
        if (result !== 'saved') {
          transition('recoverable', 'storage');
          return false;
        }
        record = next;
      }
      verifiedUser = Object.freeze({ ...user });
      transition('authenticated');
      return true;
    }).finally(() => {
      if (profileWrite?.promise === task) profileWrite = undefined;
    });
    profileWrite = { generation: current, promise: task };
    return task;
  }

  function profileUnavailable(stamp: AccessStamp, why: 'profile-unavailable' | 'profile-format' = 'profile-unavailable') {
    if (matches(stamp) && flight?.generation !== generation) {
      transition('recoverable', why);
    }
  }

  async function rejectProfile(stamp: AccessStamp, why: 'rejected' | 'profile-forbidden') {
    if (!matches(stamp)) return false;
    const previous = record?.refreshToken;
    endGeneration('reauthRequired', why);
    const local = storage.invalidate();
    void remoteLogout(previous);
    await local;
    return true;
  }

  function signalForGeneration(current: number) {
    return current === generation ? lifetime.signal : undefined;
  }

  async function signOut() {
    const oldToken = record?.refreshToken;
    const current = endGeneration('signingOut');
    const localTask = storage.invalidate();
    const remoteTask = remoteLogout(oldToken);
    const local = await localTask;
    if (generation === current) {
      if (local === 'cleared') transition('anonymous');
      else transition('recoverable', 'local-invalidation');
    }
    return { local, remote: await remoteTask };
  }

  function recoverable(why: SessionReason): RefreshResult {
    transition('recoverable', why);
    return { outcome: 'recoverable', reason: why };
  }

  async function runRefresh(current: number, signal: AbortSignal): Promise<RefreshResult> {
    if (profileWrite?.generation === current) await profileWrite.promise;
    if (generation !== current) return { outcome: 'superseded' };
    const original = record;
    if (!original) return { outcome: 'unavailable' };
    if ((parseUtcInstant(original.refreshExpiresAt) ?? 0) <= now()) {
      endGeneration('reauthRequired', 'expired');
      await storage.invalidate();
      return { outcome: 'reauthRequired', reason: 'expired' };
    }
    if (!isOnline()) return recoverable('offline');

    const isCurrent = () => current === generation;
    transition('refreshing');
    const pending = { ...original, refreshPending: true };
    const staged = await storage.write(pending, isCurrent);
    if (!isCurrent()) return { outcome: 'superseded' };
    if (staged !== 'saved') return recoverable('storage');

    const restoreUnsent = async (why: SessionReason): Promise<RefreshResult> => {
      const restored = await storage.write(original, isCurrent);
      if (!isCurrent()) return { outcome: 'superseded' };
      if (restored === 'saved') return recoverable(why);
      endGeneration('reauthRequired', 'storage');
      return { outcome: 'reauthRequired', reason: 'storage' };
    };

    if (!isOnline()) return restoreUnsent('offline');
    let dispatched = false;
    let pair: MobileSessionResponse;
    try {
      const value = await api.refresh({ refreshToken: original.refreshToken }, {
        signal,
        onDispatch: () => { dispatched = true; },
      });
      if (!isCurrent()) return { outcome: 'superseded' };
      pair = decodeSessionResponse(value);
      if (pair.refreshToken === original.refreshToken ||
        (parseUtcInstant(pair.refreshExpiresAt) ?? 0) <= now()) throw new ApiError('format');
    } catch (error) {
      if (!isCurrent()) return { outcome: 'superseded' };
      if (!dispatched && error instanceof ApiError && (error.kind === 'configuration' || error.kind === 'cancelled')) {
        return restoreUnsent(error.kind === 'configuration' ? 'configuration' : 'cancelled-before-send');
      }
      if (dispatched && error instanceof ApiError && error.status === 401 && error.serverCode === 'MOBILE_AUTH_002') {
        endGeneration('reauthRequired', 'rejected');
        await storage.invalidate();
        return { outcome: 'reauthRequired', reason: 'rejected' };
      }
      // A delivery or outcome we cannot prove leaves the durable pending record intact.
      endGeneration('reauthRequired', 'refresh-uncertain');
      return { outcome: 'reauthRequired', reason: 'refresh-uncertain' };
    }

    const next = { ...original, refreshToken: pair.refreshToken, refreshExpiresAt: pair.refreshExpiresAt, refreshPending: false };
    const saved = await storage.write(next, isCurrent);
    if (!isCurrent()) return { outcome: 'superseded' };
    if (saved !== 'saved') {
      endGeneration('reauthRequired', 'storage');
      // The failed write may have reached native storage. Block/remove it before a future restore.
      const invalidating = storage.invalidate();
      void remoteLogout(pair.refreshToken);
      await invalidating;
      return { outcome: 'reauthRequired', reason: 'storage' };
    }

    record = next;
    publishAccess(pair);
    return { outcome: 'refreshed', access: { generation, accessVersion } };
  }

  function refresh(): Promise<RefreshResult> {
    const current = generation;
    if (flight?.generation === current) return flight.promise;
    const signal = lifetime.signal;
    const promise = Promise.resolve().then(() => runRefresh(current, signal)).finally(() => {
      if (flight?.promise === promise) flight = undefined;
    });
    flight = { generation: current, promise };
    return promise;
  }

  async function onUnauthorized(request: UnauthorizedRequest): Promise<'retry' | undefined> {
    const version = request.accessVersion;
    if (!request.replayAllowed || !access || request.signal.aborted || request.generation !== generation ||
      version === undefined || version > accessVersion) return undefined;
    if (version < accessVersion && !isAccessExpired()) return 'retry';

    const shared = refresh();
    const result = await new Promise<RefreshResult | undefined>(resolve => {
      const cancel = () => resolve(undefined);
      request.signal.addEventListener('abort', cancel, { once: true });
      void shared.then(value => resolve(value), () => resolve(undefined)).finally(() => {
        request.signal.removeEventListener('abort', cancel);
      });
      if (request.signal.aborted) cancel();
    });
    if (result?.outcome === 'refreshed' && !request.signal.aborted && request.generation === generation) return 'retry';
  }

  return {
    snapshot, subscribe, restore, beginLogin, rejectLogin, acceptLogin, confirmUser, profileUnavailable, rejectProfile,
    signalForGeneration,
    signOut, refresh, getSession, profileAccess, isAccessExpired, onUnauthorized,
  };
}

export type SessionCoordinator = ReturnType<typeof createSessionCoordinator>;
