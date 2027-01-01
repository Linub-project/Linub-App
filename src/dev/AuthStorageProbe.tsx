import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/errors';
import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { MeResponse } from '@/features/auth/api/types';
import { createSessionCoordinator } from '@/features/auth/session/coordinator';
import { createNativeSessionStorage, newLocalSessionId } from '@/features/auth/storage/nativeSessionStorage';
import { spacing } from '@/theme/tokens';

const storage = createNativeSessionStorage({ environment: 'local', origin: 'https://auth-fixture.invalid' }, 'fixture');
const fixtureApi = () => ({
  async refresh(_input: unknown, options?: { onDispatch?: () => void }) {
    options?.onDispatch?.();
    if (loseResponse) throw new ApiError('network');
    return fakePair();
  },
  async logout() { /* Local fixture without a transport. */ },
});
let loseResponse = false;

function fakePair() {
  const id = newLocalSessionId().replaceAll('-', '');
  return {
    accessToken: 'p2ai-fixture.' + id + '.native',
    refreshToken: id + 'fixtureAuth',
    accessExpiresAt: new Date(Date.now() + 900_000).toISOString(),
    refreshExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  };
}

function createProbeSession() {
  return createSessionCoordinator({ storage, api: fixtureApi(), newId: newLocalSessionId });
}

let session = createProbeSession();

export function AuthStorageProbe({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('대기');
  async function run(action: () => Promise<string>) {
    setBusy(true);
    try { setStatus(await action()); }
    catch { setStatus('검증 실패'); }
    finally { setBusy(false); }
  }

  async function install(userId: number) {
    const generation = await session.beginLogin();
    if (generation === null || !await session.acceptLogin(generation, fakePair())) return '저장 실패';
    const stamp = session.profileAccess();
    const user: MeResponse = { userId, nickname: '검증 계정', role: 'USER', certificated: null, profileUrl: null,
      email: 'account@auth-fixture.invalid', introduce: null };
    if (!stamp || !await session.confirmUser(stamp, user)) return '회원 확인 실패';
    const stored = await storage.open();
    return stored.status === 'ready' && stored.record.userId === String(userId)
      ? (userId === 1 ? '계정 A 저장 및 확인' : '계정 B 교체 및 확인') : '읽기 실패';
  }

  async function rotate() {
    await session.restore();
    const result = await session.refresh();
    const stored = await storage.open();
    return result.outcome === 'refreshed' && stored.status === 'ready' ? '토큰 교체 확인' : '교체 실패';
  }

  return (
    <ScrollScreen header={<AppHeader title="인증 저장소 검증" onBack={onClose} />} bottomInset>
      <View style={styles.actions}>
        <Text accessibilityLiveRegion="polite" testID="p2ai-native-result">{status}</Text>
        <Button label="계정 A 저장" disabled={busy} onPress={() => { void run(() => install(1)); }} />
        <Button label="레코드 읽기" disabled={busy} onPress={() => { void run(async () => {
          const stored = await storage.open();
          return stored.status === 'ready' ? '레코드 읽기 확인' : stored.status;
        }); }} />
        <Button label="토큰 교체" disabled={busy} onPress={() => { void run(rotate); }} />
        <Button label="갱신 응답 유실" disabled={busy} onPress={() => { void run(async () => {
          loseResponse = true;
          try {
            await session.restore();
            const result = await session.refresh();
            return result.outcome === 'reauthRequired' && (await storage.open()).status === 'pending'
              ? '갱신 대기 기록 확인' : '응답 유실 확인 실패';
          } finally {
            loseResponse = false;
          }
        }); }} />
        <Button label="콜드 스타트 판정" disabled={busy} onPress={() => { void run(async () => {
          session = createProbeSession();
          const restored = await session.restore();
          return restored.reason === 'refresh-uncertain' ? '재인증 필요 · pending' : '복구 상태 · ' + restored.phase;
        }); }} />
        <Button label="계정 B로 교체" disabled={busy} onPress={() => { void run(() => install(2)); }} />
        <Button label="세션 정리" disabled={busy} onPress={() => { void run(async () => {
          const result = await session.signOut();
          return result.local === 'cleared' && (await storage.open()).status === 'missing' ? '삭제 확인' : '삭제 실패';
        }); }} />
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.lg } });
