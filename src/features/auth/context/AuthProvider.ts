import {
  createContext, createElement, Fragment, useContext, useEffect, useMemo, useSyncExternalStore,
  type PropsWithChildren, type ReactNode,
} from 'react';

import type { PrivateQueryScope } from '../../../query/client.ts';
import type { Environment } from '../../../config/environment.ts';
import type { AuthApi } from '../api/authApi.ts';
import type { MobileLoginRequest } from '../api/types.ts';
import type { AuthApplication, LoginResult, LogoutResult, RecoveryResult } from '../application.ts';
import type { SessionSnapshot } from '../session/types.ts';

export type AuthStatus = SessionSnapshot['phase'];
export type AuthUser = NonNullable<SessionSnapshot['user']>;

export type AuthContextValue = {
  status: AuthStatus;
  reason: SessionSnapshot['reason'];
  user: AuthUser | null;
  generation: number;
  accessVersion: number;
  isAuthenticated: boolean;
  canAccessProtected: boolean;
  isBooting: boolean;
  needsLogin: boolean;
  needsReauthentication: boolean;
  canRetryRecovery: boolean;
  isCertified: boolean;
  scope: PrivateQueryScope | null;
  environment: Environment | null;
  registration: Pick<AuthApi, 'signup' | 'sendSignupEmail' | 'verifySignupEmail'> | null;
  login(input: MobileLoginRequest, signal?: AbortSignal): Promise<LoginResult>;
  logout(): Promise<LogoutResult>;
  retryRecovery(): Promise<RecoveryResult>;
  canCommitProtected(scope: PrivateQueryScope): boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const configuration: SessionSnapshot = Object.freeze({
  phase: 'recoverable', reason: 'configuration', generation: 0, accessVersion: 0,
  userId: null, user: null, profilePending: false,
});
const configurationSnapshot = () => configuration;
const noSubscription = () => () => {};

const unavailable = {
  login: async (): Promise<LoginResult> => ({ outcome: 'failed', kind: 'configuration' }),
  logout: async (): Promise<LogoutResult> => ({ local: 'unconfirmed', remote: 'skipped' }),
  retryRecovery: async (): Promise<RecoveryResult> => ({ outcome: 'recoverable', reason: 'configuration' }),
  canCommitProtected: () => false,
};

export function AuthProvider({ application, children }: PropsWithChildren<{ application: AuthApplication | null }>) {
  if (useContext(AuthContext)) throw new Error('AuthProvider must be mounted once at the app root.');
  const state = useSyncExternalStore(
    application?.session.subscribe ?? noSubscription,
    application?.session.snapshot ?? configurationSnapshot,
    configurationSnapshot,
  );
  useEffect(() => application?.connect(), [application]);

  const value = useMemo<AuthContextValue>(() => {
    const { phase, reason, user, generation, accessVersion } = state;
    const scope = user ? { userId: String(user.userId), generation } : null;
    return {
      status: phase, reason, user, generation, accessVersion,
      isAuthenticated: scope !== null,
      canAccessProtected: scope !== null,
      isBooting: phase === 'booting' || (!user && phase === 'refreshing'),
      needsLogin: phase === 'anonymous' || phase === 'reauthRequired',
      needsReauthentication: phase === 'reauthRequired',
      canRetryRecovery: phase === 'recoverable' && application !== null,
      isCertified: user?.role === 'USER' && user.certificated === true,
      scope,
      environment: application?.environment ?? null,
      registration: application ? {
        signup: application.api.signup,
        sendSignupEmail: application.api.sendSignupEmail,
        verifySignupEmail: application.api.verifySignupEmail,
      } : null,
      login: application?.login ?? unavailable.login,
      logout: application?.logout ?? unavailable.logout,
      retryRecovery: application?.retryRecovery ?? unavailable.retryRecovery,
      canCommitProtected: application?.canCommitProtected ?? unavailable.canCommitProtected,
    };
  }, [application, state]);
  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used within AuthProvider.');
  return auth;
}

export function ProtectedContent({ children, fallback = null }: PropsWithChildren<{ fallback?: ReactNode }>) {
  const { canAccessProtected, generation } = useAuth();
  return createElement(Fragment, { key: canAccessProtected ? generation : 'public' },
    canAccessProtected ? children : fallback);
}
