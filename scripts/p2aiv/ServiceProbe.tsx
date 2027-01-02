import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import { apiClient } from '@/api/runtimeClient';
import { decodeMeResponse } from '@/features/auth/api/decoders';
import { useAuth } from '@/features/auth/context/AuthProvider';
import { getRuntimeAuth } from '@/features/auth/runtime';
import { readInstallationMarker } from '@/features/auth/storage/installation';
import { decodeStoredSession } from '@/features/auth/storage/sessionRecord';
import { appQueryClient, privateQueryKey, publicQueryKey } from '@/query/client';

const me = '/api/v1/users/me';
const localOrigins = new Set(['https://127.0.0.1:19443', 'https://127.0.0.1:19444']);
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

async function outcome(work: () => Promise<unknown>) {
  try {
    await work();
    return 'ok';
  } catch (error) {
    return error instanceof ApiError ? error.kind : 'blocked';
  }
}

// This screen is copied into the isolated Android Metro tree by prepare_metro.py.
export function ServiceProbe() {
  const auth = useAuth();
  const cancelled = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState('');
  const environment = auth.environment;
  if (!__DEV__ || process.env.EXPO_PUBLIC_LINUB_SERVICE_AUTH_CHECK !== '1' ||
    process.env.EXPO_PUBLIC_LINUB_AUTH_FIXTURE === '1' || environment?.name !== 'staging' ||
    !localOrigins.has(environment.apiOrigin)) return null;

  const configuredEnvironment = environment;
  function read(tag: string, signal?: AbortSignal) {
    return apiClient.request(me, {
      auth: 'required', replay: 'safe-read', query: { p2aivProbe: tag }, signal, decode: decodeMeResponse,
      timeoutMs: tag === 'cache' ? 30_000 : undefined,
    });
  }

  async function burst() {
    const controller = new AbortController();
    cancelled.current = controller;
    const reads = ['burst-a', 'burst-b', 'burst-late', 'burst-cancel'].map(tag =>
      outcome(() => read(tag, tag === 'burst-cancel' ? controller.signal : undefined)));
    setReport('burst started');
    setReport('burst ' + (await Promise.all(reads)).join(' '));
  }

  async function recordSummary() {
    const marker = readInstallationMarker(await AsyncStorage.getItem('linub.auth.service.installation'));
    const fixtureMarker = await AsyncStorage.getItem('linub.auth.fixture.installation');
    const fixture = await SecureStore.getItemAsync('linub.auth.fixture.record', options);
    const raw = await SecureStore.getItemAsync('linub.auth.service.record', options);
    const state = marker ? decodeStoredSession(raw, marker.id, {
      environment: configuredEnvironment.name, origin: configuredEnvironment.apiOrigin,
    }, Date.now()).status : 'no-marker';
    setReport(`storage ${state} fixture=${fixture !== null || fixtureMarker !== null ? 'present' : 'empty'}`);
  }

  async function cachedRead() {
    const scope = auth.scope;
    if (!scope) return;
    appQueryClient.setQueryData(publicQueryKey(configuredEnvironment, ['p2aiv']), true);
    const key = privateQueryKey(configuredEnvironment, scope, ['p2aiv']);
    const result = await outcome(() => appQueryClient.fetchQuery({
      queryKey: key,
      staleTime: 0,
      queryFn: async ({ signal }) => {
        const user = await read('cache', signal);
        if (!auth.canCommitProtected(scope)) throw new Error('Generation ended.');
        return user;
      },
    }));
    setReport('cache ' + result);
  }

  async function delayedMutation() {
    const scope = auth.scope;
    if (!scope) return;
    const result = await outcome(async () => {
      await apiClient.request('/api/v1/notifications/read/all', {
        method: 'PATCH', response: 'void', auth: 'required', query: { p2aivProbe: 'mutation' },
        timeoutMs: 30_000,
      });
      if (!auth.canCommitProtected(scope)) throw new Error('Generation ended.');
    });
    setReport('mutation ' + result);
  }

  function cacheSummary() {
    const publicPresent = appQueryClient.getQueryData(publicQueryKey(configuredEnvironment, ['p2aiv'])) === true;
    const privateCount = appQueryClient.getQueryCache().findAll({
      queryKey: [configuredEnvironment.name, configuredEnvironment.apiOrigin, 'private'],
    }).length;
    setReport(`public=${publicPresent} private=${privateCount}`);
  }

  function action(label: string, onPress: () => void) {
    return (
      <Pressable accessibilityRole="button" testID={`p2aiv-${label}`} style={styles.button} onPress={onPress}>
        <Text>{label}</Text>
      </Pressable>
    );
  }

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      {action('open', () => setOpen(true))}
      <Modal visible={open} onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.panel}>
          <ScrollView>
            <Text testID="p2aiv-state">{`phase=${auth.status} reason=${auth.reason ?? '-'} g=${auth.generation} v=${auth.accessVersion}`}</Text>
            <Text testID="p2aiv-result">{report}</Text>
            {action('close', () => setOpen(false))}
            {action('burst', () => void burst())}
            {action('cancel', () => cancelled.current?.abort())}
            {action('read', () => void outcome(() => read('single')).then(result => setReport('read ' + result)))}
            {action('secure', () => void recordSummary().catch(() => setReport('storage unavailable')))}
            {action('cache', () => void cachedRead())}
            {action('mutation', () => void delayedMutation())}
            {action('cache-summary', cacheSummary)}
            {action('recover', () => void getRuntimeAuth()?.retryRecovery().then(result => setReport('recover ' + result.outcome)))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 115, right: 8 },
  panel: { flex: 1, backgroundColor: 'white', padding: 12 },
  button: { alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 13, backgroundColor: '#e0e7ff' },
});
