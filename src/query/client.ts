import { QueryClient, type QueryKey } from '@tanstack/react-query';

import type { Environment } from '../config/environment.ts';
import { ApiError } from '../api/errors.ts';
import { runtimeState } from '../runtimeState.ts';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 60_000, retry: false, refetchOnReconnect: true, refetchOnWindowFocus: true },
      mutations: { retry: false },
    },
  });
}

export const appQueryClient = runtimeState.queryClient ??= createQueryClient();

export function safeReadRetry(failureCount: number, error: unknown) {
  if (failureCount >= 1 || !(error instanceof ApiError)) return false;
  return error.kind === 'network' || error.kind === 'timeout' ||
    (error.kind === 'server' && (error.status === 502 || error.status === 503 || error.status === 504));
}

export type PrivateQueryScope = Readonly<{ userId: string; generation: number }>;

function privatePrefix(environment: Environment, scope: PrivateQueryScope) {
  return [environment.name, environment.apiOrigin, 'private', scope.userId, scope.generation] as const;
}

export function publicQueryKey(environment: Environment, key: QueryKey) {
  return [environment.name, environment.apiOrigin, 'public', ...key] as const;
}

export function privateQueryKey(environment: Environment, scope: PrivateQueryScope, key: QueryKey) {
  return [...privatePrefix(environment, scope), ...key] as const;
}

export async function removePrivateQueries(client: QueryClient, environment: Environment, scope: PrivateQueryScope) {
  const filter = { queryKey: privatePrefix(environment, scope) };
  await client.cancelQueries(filter, { silent: true });
  client.removeQueries(filter);
}
