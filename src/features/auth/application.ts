import type { QueryClient } from '@tanstack/react-query';

import { createApiClient } from '../../api/client.ts';
import { ApiError, type ApiErrorKind } from '../../api/errors.ts';
import type { Environment } from '../../config/environment.ts';
import { removePrivateQueries, type PrivateQueryScope } from '../../query/client.ts';
import { createAuthApi } from './api/authApi.ts';
import type { MobileLoginRequest } from './api/types.ts';
import { createSessionCoordinator, type SessionCoordinator } from './session/coordinator.ts';
import type { AccessStamp, RefreshResult, SessionReason, SessionSnapshot } from './session/types.ts';
import type { SessionStorage } from './storage/sessionStorage.ts';
import { isLoginInput } from './validation/authValidation.ts';

export type AuthLifecycle = {
  get(): { ready: boolean; active: boolean; online: boolean };
  subscribe(listener: () => void): () => void;
};

export type RecoveryResult =
  | { outcome: 'authenticated' | 'anonymous' | 'waiting' | 'superseded' | 'busy' }
  | { outcome: 'recoverable' | 'reauthRequired'; reason: SessionReason };

export type LoginResult = RecoveryResult | {
  outcome: 'failed';
  kind: ApiErrorKind;
  status?: number;
  serverCode?: string;
};

export type LogoutResult = Awaited<ReturnType<SessionCoordinator['signOut']>>;

type Options = {
  environment: Environment;
  storage: SessionStorage;
  queryClient: QueryClient;
  lifecycle: AuthLifecycle;
  newId(): string;
  now?: () => number;
  transport?: typeof fetch;
};

const foregroundRefreshWindow = 30_000;

function sameAccess(left: AccessStamp | null, right: AccessStamp) {
  return left?.generation === right.generation && left.accessVersion === right.accessVersion;
}

export function createAuthApplication({ environment, storage, queryClient, lifecycle, newId, now, transport }: Options) {
  const resolve = () => environment;
  const isOnline = () => {
    const state = lifecycle.get();
    return state.ready && state.online;
  };
  const publicAuth = createAuthApi(createApiClient(resolve, { fetch: transport }));
  const session = createSessionCoordinator({ storage, api: publicAuth, newId, now, isOnline });
  const profile = createAuthApi(createApiClient(resolve, { fetch: transport, session: { getSession: session.profileAccess } }));
  const sessionAdapter = { getSession: session.getSession, onUnauthorized: session.onUnauthorized };
  const client = createApiClient(resolve, { fetch: transport, session: sessionAdapter });
  const api = { ...publicAuth, me: profile.me };
  let latest = session.snapshot();
  let cleanup = Promise.resolve();
  let loginGeneration: number | undefined;
  let recovery: { generation: number; promise: Promise<RecoveryResult> } | undefined;
  let mounts = 0;
  let disconnect: (() => void) | undefined;
  let initialized = false;
  let eligible = false;

  // Keeps prior generations isolated even when React is between mounts. Query cancellation does
  // not wait for the auth operation, which may itself be handling this query's 401.
  session.subscribe(() => {
    const previous = latest;
    latest = session.snapshot();
    if (previous.generation !== latest.generation && previous.userId !== null) {
      const removing = removePrivateQueries(queryClient, environment, {
        generation: previous.generation, userId: previous.userId,
      });
      cleanup = Promise.all([cleanup, removing]).then(() => {});
    }
  });

  function canCommitProtected(scope: PrivateQueryScope) {
    const state = session.snapshot();
    return state.userId === scope.userId && state.generation === scope.generation;
  }

  function current(generation: number) { return session.snapshot().generation === generation; }

  function outcome(state: SessionSnapshot = session.snapshot()): RecoveryResult {
    if (state.phase === 'reauthRequired' || state.phase === 'recoverable') {
      return { outcome: state.phase, reason: state.reason ?? 'storage' };
    }
    if (state.user) return { outcome: 'authenticated' };
    return { outcome: state.phase === 'anonymous' ? 'anonymous' : 'waiting' };
  }

  function resultAfter(generation: number): RecoveryResult {
    const state = session.snapshot();
    if (state.generation === generation ||
      (state.generation === generation + 1 && state.phase === 'reauthRequired')) return outcome(state);
    return { outcome: 'superseded' };
  }

  async function confirmProfile(generation: number, canRotate = true): Promise<RecoveryResult> {
    const stamp = session.profileAccess();
    if (!stamp || stamp.generation !== generation) return { outcome: 'superseded' };
    if (!isOnline()) {
      session.profileUnavailable(stamp);
      return outcome();
    }
    try {
      const user = await api.me(stamp.generationSignal);
      if (!sameAccess(session.profileAccess(), stamp)) return { outcome: 'superseded' };
      await session.confirmUser(stamp, user);
      return resultAfter(generation);
    } catch (error) {
      if (!sameAccess(session.profileAccess(), stamp)) return { outcome: 'superseded' };
      const status = error instanceof ApiError ? error.status : undefined;
      if (status === 401 && canRotate) {
        const rotated = await session.refresh();
        return rotated.outcome === 'refreshed' ? confirmProfile(generation, false) : resultAfter(generation);
      }
      if (status === 401 || status === 403) {
        await session.rejectProfile(stamp, status === 403 ? 'profile-forbidden' : 'rejected');
        return resultAfter(generation);
      }
      session.profileUnavailable(stamp, error instanceof ApiError && error.kind === 'format' ? 'profile-format' : 'profile-unavailable');
      return outcome();
    }
  }

  async function login(input: MobileLoginRequest, signal?: AbortSignal): Promise<LoginResult> {
    if (!isLoginInput(input)) return { outcome: 'failed', kind: 'input' };
    if (signal?.aborted) return { outcome: 'superseded' };
    if (loginGeneration === session.snapshot().generation) return { outcome: 'busy' };
    if (!isOnline()) return { outcome: 'recoverable', reason: 'offline' };

    const starting = session.beginLogin();
    const generation = session.snapshot().generation;
    loginGeneration = generation;
    const cancel = () => {
      if (current(generation) && !session.snapshot().user) void logout();
    };
    signal?.addEventListener('abort', cancel, { once: true });
    try {
      const lease = await starting;
      await cleanup;
      if (!current(generation)) return { outcome: 'superseded' };
      if (lease === null) return outcome();
      const pair = await api.login(input, session.signalForGeneration(lease));
      if (!current(generation)) return { outcome: 'superseded' };
      if (!await session.acceptLogin(lease, pair)) return resultAfter(generation);
      return await confirmProfile(generation);
    } catch (error) {
      if (!current(generation)) return { outcome: 'superseded' };
      session.rejectLogin(generation);
      if (error instanceof ApiError) {
        return { outcome: 'failed', kind: error.kind, status: error.status, serverCode: error.serverCode };
      }
      return { outcome: 'recoverable', reason: 'storage' };
    } finally {
      signal?.removeEventListener('abort', cancel);
      if (loginGeneration === generation) loginGeneration = undefined;
    }
  }

  async function logout(): Promise<LogoutResult> {
    const ending = session.signOut();
    const removing = cleanup;
    const [result] = await Promise.all([ending, removing]);
    return result;
  }

  async function runRecovery(generation: number, manual: boolean): Promise<RecoveryResult> {
    await cleanup;
    if (!current(generation)) return { outcome: 'superseded' };
    const before = session.snapshot();
    if (before.reason === 'local-invalidation') {
      if (manual) {
        const ending = logout();
        const nextGeneration = session.snapshot().generation;
        await ending;
        return current(nextGeneration) ? outcome() : { outcome: 'superseded' };
      }
      return outcome();
    }

    const restored = await session.restore();
    if (!current(generation)) return { outcome: 'superseded' };
    if (restored.phase === 'reauthRequired' || restored.phase === 'anonymous') return outcome(restored);
    if (!manual && !lifecycle.get().active && isOnline()) return outcome(restored);

    const access = session.profileAccess();
    const profileNeedsRetry = restored.phase === 'recoverable';
    if (restored.phase !== 'refreshing' && access && !session.isAccessExpired()) {
      if (!restored.user || profileNeedsRetry || manual) return confirmProfile(generation);
      if (!isOnline() || !session.isAccessExpired(foregroundRefreshWindow)) return outcome(restored);
    }

    const rotated: RefreshResult = await session.refresh();
    if (rotated.outcome !== 'refreshed') return resultAfter(generation);
    const state = session.snapshot();
    if (!current(generation)) return { outcome: 'superseded' };
    return state.user && !profileNeedsRetry && !manual ? outcome(state) : confirmProfile(generation, false);
  }

  function recover(manual: boolean): Promise<RecoveryResult> {
    const state = session.snapshot();
    if (loginGeneration === state.generation || state.phase === 'switching' || state.phase === 'signingOut') {
      return Promise.resolve({ outcome: 'busy' });
    }
    if (recovery?.generation === state.generation) return recovery.promise;
    const promise = Promise.resolve().then(() => runRecovery(state.generation, manual)).finally(() => {
      if (recovery?.promise === promise) recovery = undefined;
    });
    recovery = { generation: state.generation, promise };
    return promise;
  }

  function onLifecycle() {
    const next = lifecycle.get();
    const wasEligible = eligible;
    eligible = next.ready && next.active && next.online;
    if (eligible && !wasEligible) {
      // If an offline recovery is still settling, evaluate this edge once afterwards.
      const settling = recovery;
      if (settling) {
        void settling.promise.then(result => {
          if (eligible && mounts > 0 && current(settling.generation) &&
            (result.outcome === 'recoverable' || result.outcome === 'waiting')) {
            return recover(false);
          }
        });
      } else {
        void recover(false);
      }
    }
  }

  function connect() {
    mounts++;
    if (mounts === 1) {
      disconnect = lifecycle.subscribe(onLifecycle);
      if (!initialized) {
        initialized = true;
        const state = lifecycle.get();
        eligible = state.ready && state.active && state.online;
        void recover(false);
      } else {
        onLifecycle();
      }
    }
    let connected = true;
    return () => {
      if (!connected) return;
      connected = false;
      if (--mounts === 0) {
        disconnect?.();
        disconnect = undefined;
      }
    };
  }

  return {
    environment, session, api, sessionAdapter, client,
    connect, login, logout, retryRecovery: () => recover(true), canCommitProtected,
  };
}

export type AuthApplication = ReturnType<typeof createAuthApplication>;
