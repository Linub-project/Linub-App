import Constants, { ExecutionEnvironment } from 'expo-constants';
import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';

import { EnvironmentError } from '@/config/environment';
import { getEnvironment } from '@/config/runtime';
import { appQueryClient } from '@/query/client';
import { authLifecycle } from '@/query/connectivity';
import { runtimeState } from '@/runtimeState';

import { createAuthApplication } from './application';
import { createNativeSessionStorage, newLocalSessionId } from './storage/nativeSessionStorage';

function createRuntimeAuth() {
  let environment;
  let namespace: 'service' | 'fixture' = 'service';
  try {
    if (__DEV__ && Platform.OS !== 'web' && process.env.EXPO_PUBLIC_APP_ENV === 'local' &&
      process.env.EXPO_PUBLIC_LINUB_AUTH_FIXTURE === '1') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { authFixtureEnvironment } = require('../../dev/authFixtureConfig') as typeof import('../../dev/authFixtureConfig');
      environment = authFixtureEnvironment;
      namespace = 'fixture';
    } else {
      environment = getEnvironment();
    }
  } catch (error) {
    if (error instanceof EnvironmentError) return null;
    throw error;
  }

  // Expo Go cannot load the Android CNG retry policy for service credentials.
  if (namespace === 'service' && Platform.OS === 'android' &&
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;

  return createAuthApplication({
    environment,
    storage: createNativeSessionStorage({ environment: environment.name, origin: environment.apiOrigin }, namespace),
    queryClient: appQueryClient,
    lifecycle: authLifecycle,
    transport: expoFetch,
    newId: newLocalSessionId,
  });
}

export function getRuntimeAuth() {
  // AuthProvider and service requests share this instance even when Metro re-evaluates this module.
  if (runtimeState.auth === undefined) runtimeState.auth = createRuntimeAuth();
  return runtimeState.auth;
}
