import { fetch as expoFetch } from 'expo/fetch';

import { getEnvironment } from '@/config/runtime';
import { getRuntimeAuth } from '@/features/auth/runtime';
import { createApiClient, type ApiSessionAdapter } from './client';

export function createRuntimeApiClient(session?: ApiSessionAdapter, resolveEnvironment = getEnvironment) {
  // Use Expo's native redirect policy even if the global fetch is overridden.
  return createApiClient(resolveEnvironment, { fetch: expoFetch, session });
}

const unconfiguredClient = createRuntimeApiClient();

export const apiClient: ReturnType<typeof createApiClient> = {
  request: (path, options) => (getRuntimeAuth()?.client ?? unconfiguredClient).request(path, options),
};
