import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { apiClient } from '@/api/runtimeClient';
import { ApiError } from '@/api/errors';
import { ScrollScreen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { ProtectedContent, useAuth } from '@/features/auth/context/AuthProvider';
import { privateQueryKey, publicQueryKey } from '@/query/client';
import { authLifecycle, useIsOnline } from '@/query/connectivity';
import { spacing } from '@/theme/tokens';

import { authFixtureEnvironment as environment } from './authFixtureConfig';

type Counts = Record<'login' | 'me' | 'refresh' | 'logout' | 'protected' | 'mutation', number>;
type Profile = { alias: string };
type Control = 'me-down' | 'me-ready' | 'refresh-lost' | 'refresh-503' | 'expire-access' | 'short-access';

const stats = () => apiClient.request<Counts>('/fixture/stats');
const control = (action: Control) => apiClient.request('/fixture/control', { method: 'POST', body: { action } });
const read = (variant?: 'late' | 'slow' | 'down', signal?: AbortSignal) => apiClient.request<Profile>(
  '/fixture/protected', { auth: 'required', replay: 'safe-read', signal, query: variant ? { [variant]: 1 } : undefined },
);

export function AuthIntegrationProbe({ onClose }: { onClose(): void }) {
  const auth = useAuth();
  const client = useQueryClient();
  const online = useIsOnline();
  const [pending, setPending] = useState(0);
  const [result, setResult] = useState('ready');
  const [counts, setCounts] = useState<Counts>();
  const [cache, setCache] = useState(() => countQueries());
  const [late, setLate] = useState('idle');

  function countQueries() {
    const cache = client.getQueryCache();
    return {
      public: cache.findAll({ queryKey: publicQueryKey(environment, []) }).length,
      private: cache.findAll({ queryKey: [environment.name, environment.apiOrigin, 'private'] }).length,
    };
  }

  async function run(action: () => Promise<string>) {
    setPending(count => count + 1);
    try {
      setResult(await action());
    } catch (error) {
      setResult(error instanceof ApiError ? error.kind + (error.status ? ' ' + error.status : '') : 'fixture-error');
    } finally {
      setCache(countQueries());
      if (authLifecycle.get().online) {
        try { setCounts(await stats()); } catch { /* Fixture may be offline. */ }
      }
      setPending(count => count - 1);
    }
  }

  async function login(alias: 'A' | 'B', mode?: Control) {
    if (mode) await control(mode);
    const value = await auth.login({ email: alias.toLowerCase() + '@auth-fixture.invalid', password: 'Test!9876' });
    return value.outcome;
  }

  async function seedQueries() {
    const { scope } = auth;
    if (!scope) return 'protected-blocked';
    client.setQueryData(publicQueryKey(environment, ['auth-fixture']), 'public');
    const profile = await client.fetchQuery({
      queryKey: privateQueryKey(environment, scope, ['auth-fixture']),
      queryFn: ({ signal }) => read(undefined, signal),
    });
    return auth.canCommitProtected(scope) ? profile?.alias ?? 'empty' : 'superseded';
  }

  async function race(withLate: boolean, mode?: Control) {
    if (mode) await control(mode);
    await control('expire-access');
    const results = await Promise.allSettled([
      read(), read(), read(withLate ? 'late' : undefined),
    ]);
    return 'reads ' + results.filter(value => value.status === 'fulfilled').length + '/' + results.length;
  }

  function startLate() {
    const { scope } = auth;
    if (!scope) return;
    setLate('in-flight');
    const work = client.fetchQuery({
      queryKey: privateQueryKey(environment, scope, ['auth-fixture-slow']),
      queryFn: ({ signal }) => read('slow', signal),
    });
    const mutation = apiClient.request<Profile>('/fixture/protected', { auth: 'required', method: 'POST', query: { slow: 1 } });
    void Promise.allSettled([work, mutation]).then(() => {
      setLate(auth.canCommitProtected(scope) ? 'current' : 'discarded');
      setCache(countQueries());
    });
  }

  return (
    <ScrollScreen bottomInset contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <Text variant="heading" accessibilityRole="header">P2-A-II Auth Integration</Text>
        <Button label="Close" variant="outline" onPress={onClose} />
      </View>
      <Text testID="auth-fixture-state" accessibilityLiveRegion="polite">
        {auth.status} {auth.reason ?? '-'} g{auth.generation} v{auth.accessVersion}
      </Text>
      <ProtectedContent fallback={<Text>Protected blocked</Text>}>
        <Text>Protected {auth.user?.nickname}</Text>
      </ProtectedContent>
      <Text>Result {result} · late {late} · work {pending}</Text>
      <Text>{online ? 'online' : 'offline'} · {authLifecycle.get().active ? 'active' : 'background'} · public {cache.public} private {cache.private}</Text>
      {counts ? <Text>HTTP login {counts.login} me {counts.me} refresh {counts.refresh} logout {counts.logout} reads {counts.protected} writes {counts.mutation}</Text> : null}
      <View style={styles.row}>
        <Button label="Login A" onPress={() => void run(() => login('A'))} />
        <Button label="Login B" onPress={() => void run(() => login('B'))} />
        <Button label="Logout" onPress={() => void run(async () => {
          const ended = await auth.logout();
          return ended.local + ' / ' + ended.remote;
        })} />
        <Button label="Retry" variant="outline" onPress={() => void run(async () => {
          if (online) await control('me-ready');
          return (await auth.retryRecovery()).outcome;
        })} />
        <Button label="Stats" variant="outline" onPress={() => void run(async () => 'updated')} />
      </View>
      <View style={styles.row}>
        <Button label="Seed caches" variant="outline" onPress={() => void run(seedQueries)} />
        <Button label="Slow query and write" variant="outline" onPress={startLate} />
        <Button label="Protected GET" variant="outline" onPress={() => void run(async () => (await read())?.alias ?? 'empty')} />
        <Button label="Burst 401" variant="outline" onPress={() => void run(() => race(false))} />
        <Button label="Late 401" variant="outline" onPress={() => void run(() => race(true))} />
        <Button label="Login A / me 503" variant="outline" onPress={() => void run(() => login('A', 'me-down'))} />
        <Button label="Login A / short access" variant="outline" onPress={() => void run(() => login('A', 'short-access'))} />
        <Button label="Protected 503" variant="outline" onPress={() => void run(async () => (await read('down'))?.alias ?? 'empty')} />
        <Button label="Lost refresh" variant="outline" onPress={() => void run(() => race(false, 'refresh-lost'))} />
        <Button label="Refresh 503" variant="outline" onPress={() => void run(() => race(false, 'refresh-503'))} />
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
});
