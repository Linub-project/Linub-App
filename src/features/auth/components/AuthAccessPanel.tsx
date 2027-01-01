import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';

import { EmptyState, ErrorState, LoadingIndicator, OfflineState } from '@/components/feedback/States';
import { Button } from '@/components/ui/Button';
import { homeHref } from '@/config/navigation';
import { spacing } from '@/theme/tokens';

import { recoveryMessage } from '../authMessages';
import { useAuth } from '../context/AuthProvider';
import type { AuthDestination } from '../navigation/returnPath';

export function AuthRecovery({ onHome, destination = '/', omitLogin = false }: {
  onHome?: () => void; destination?: AuthDestination; omitLogin?: boolean;
}) {
  const auth = useAuth();
  const inFlight = useRef(false);
  const [checking, setChecking] = useState(false);
  const retry = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setChecking(true);
    try { await auth.retryRecovery(); }
    finally {
      inFlight.current = false;
      setChecking(false);
    }
  };
  if (checking) return <LoadingIndicator label="로그인 상태 다시 확인 중" />;
  if (auth.reason === 'offline') return (
    <View style={styles.actions}>
      <OfflineState onRetry={auth.canRetryRecovery ? () => void retry() : undefined} />
      {onHome ? <Button label="홈으로" variant="ghost" onPress={onHome} /> : null}
    </View>
  );
  return (
    <ErrorState title={auth.reason === 'configuration' ? '로그인 설정을 확인해 주세요' : '로그인 상태를 다시 확인해 주세요'}
      description={recoveryMessage(auth.reason)} action={
        <View style={styles.actions}>
          {auth.canRetryRecovery ? <Button label="다시 확인" onPress={() => void retry()} /> : null}
          {!omitLogin && (auth.reason === 'storage' || auth.reason === 'profile-unavailable' || auth.reason === 'profile-format')
            ? <Button label="다시 로그인" variant="outline"
              onPress={() => router.push({ pathname: '/login', params: { returnTo: destination } })} /> : null}
          {onHome ? <Button label="홈으로" variant="ghost" onPress={onHome} /> : null}
        </View>
      } />
  );
}

export function AuthAccessPanel({ destination }: { destination: AuthDestination }) {
  const auth = useAuth();
  if (auth.isBooting || auth.status === 'signingOut' || auth.status === 'switching') {
    const label = auth.status === 'signingOut' ? '로그아웃 중' : auth.status === 'switching' ? '로그인 처리 중' : '로그인 상태 확인 중';
    return <LoadingIndicator label={label} />;
  }
  if (!auth.needsLogin) {
    return <AuthRecovery destination={destination}
      onHome={destination === '/account' ? undefined : () => router.navigate(homeHref)} />;
  }
  return (
    <EmptyState title={auth.needsReauthentication ? '다시 로그인해 주세요' : '로그인이 필요해요'}
      description={auth.needsReauthentication ? recoveryMessage(auth.reason) : '로그인하면 회원 기능을 이용할 수 있어요. 홈과 사전은 로그인 없이 이용할 수 있어요.'}
      action={
        <View style={styles.actions}>
          <Button label={auth.needsReauthentication ? '다시 로그인' : '로그인'}
            onPress={() => router.push({ pathname: '/login', params: { returnTo: destination } })} />
          <Button label="회원가입" variant="outline"
            onPress={() => router.push({ pathname: '/signup', params: { returnTo: destination } })} />
        </View>
      } />
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.md, alignSelf: 'stretch' } });
