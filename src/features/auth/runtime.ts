import { onlineManager } from '@tanstack/react-query';

import { createRuntimeApiClient } from '@/api/runtimeClient';
import { getEnvironment } from '@/config/runtime';

import { createAuthApi } from './api/authApi';
import { createSessionCoordinator } from './session/coordinator';
import { createNativeSessionStorage, newLocalSessionId } from './storage/nativeSessionStorage';

function createRuntimeAuth() {
  const environment = getEnvironment();
  const resolve = () => environment;
  const storage = createNativeSessionStorage({ environment: environment.name, origin: environment.apiOrigin }, 'service');
  const api = createAuthApi(createRuntimeApiClient(undefined, resolve));
  const session = createSessionCoordinator({ storage, api, newId: newLocalSessionId, isOnline: () => onlineManager.isOnline() });

  // Only this /me API can use the prepared credential while membership is unconfirmed.
  const profile = createAuthApi(createRuntimeApiClient({ getSession: session.profileAccess }, resolve));
  return {
    session,
    api: { ...api, me: profile.me },
    sessionAdapter: { getSession: session.getSession, onUnauthorized: session.onUnauthorized },
  };
}

let runtime: ReturnType<typeof createRuntimeAuth> | undefined;

export function getRuntimeAuth() {
  return runtime ??= createRuntimeAuth();
}
