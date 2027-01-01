import type { QueryClient } from '@tanstack/react-query';

import type { AuthApplication } from './features/auth/application.ts';

// Keep app-wide instances across Fast Refresh of their consumers and factories.
export const runtimeState: {
  auth?: AuthApplication | null;
  queryClient?: QueryClient;
  networkReady: boolean;
  readinessListeners: Set<() => void>;
} = { networkReady: false, readinessListeners: new Set() };
