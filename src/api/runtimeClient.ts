import { fetch as expoFetch } from 'expo/fetch';

import { getEnvironment } from '@/config/runtime';
import { createApiClient, type ApiSessionAdapter } from './client';

export function createRuntimeApiClient(session?: ApiSessionAdapter, resolveEnvironment = getEnvironment) {
  // Use Expo's native redirect policy even if the global fetch is overridden.
  return createApiClient(resolveEnvironment, { fetch: expoFetch, session });
}

export const apiClient = createRuntimeApiClient();
