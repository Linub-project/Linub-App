import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { apiClient } from '@/api/runtimeClient';
import { ApiError } from '@/api/errors';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { EmptyState, ErrorState, LoadingIndicator, OfflineState, Skeleton } from '@/components/feedback/States';
import { useToast } from '@/components/feedback/Toast';
import { Button } from '@/components/ui/Button';
import { Card, Chip, SectionHeader } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { getEnvironment } from '@/config/runtime';
import { publicQueryKey, safeReadRetry } from '@/query/client';
import { useIsOnline } from '@/query/connectivity';
import { colors, spacing } from '@/theme/tokens';

const states = ['로딩', '스켈레톤', '빈 상태', '오류', '오프라인'] as const;

function fixtureSource() {
  try {
    const env = getEnvironment();
    const origin = new URL(env.apiOrigin);
    const loopback = ['localhost', '127.0.0.1', '10.0.2.2', '[::1]'].includes(origin.hostname);
    return env.allowMocks && loopback && origin.port === '8765' ? env : undefined;
  } catch {
    return undefined;
  }
}

export function FeedbackShowcase() {
  const [state, setState] = useState<typeof states[number]>('빈 상태');
  const [dialog, setDialog] = useState(false);
  const showToast = useToast();
  const online = useIsOnline();
  const source = fixtureSource();
  const query = useQuery({
    queryKey: source ? publicQueryKey(source, ['p1-showcase-health']) : ['p1-showcase-local-only'],
    queryFn: async ({ signal }) => {
      if (!source) return '로컬 UI fixture';
      return await apiClient.request('/health', {
        signal,
        decode: value => {
          if (!value || typeof value !== 'object' || !('service' in value) || value.service !== 'linub-p0t') {
            throw new ApiError('format');
          }
          return '로컬 서버 연결 확인';
        },
      });
    },
    retry: safeReadRetry,
    staleTime: 0,
  });

  return (
    <>
      <SectionHeader title="연결과 갱신" />
      <Text testID="showcase-connectivity" color={online ? colors.success : colors.danger}>
        {online ? '온라인' : '오프라인'}
      </Text>
      {query.data ? <Text>{query.data}{query.isFetching ? ' · 갱신 중' : ''}</Text> : null}
      {query.error ? <ErrorState error={query.error instanceof ApiError ? query.error : undefined} /> : null}
      {query.isPending && query.isFetching ? <LoadingIndicator /> : null}
      <Button label="새로고침" variant="outline" loading={query.isFetching} disabled={!online}
        onPress={() => { void query.refetch(); }} />
      <SectionHeader title="화면 상태" />
      <View style={styles.row}>
        {states.map(item => <Chip key={item} label={item} selected={item === state} onPress={() => setState(item)} />)}
      </View>
      <Card>
        {state === '로딩' && <LoadingIndicator />}
        {state === '스켈레톤' && <View accessibilityLabel="목록을 불러오는 중" style={styles.skeleton}>
          <Skeleton style={styles.long} /><Skeleton style={styles.short} />
        </View>}
        {state === '빈 상태' && <EmptyState title="표시할 항목이 없어요" description="데이터가 추가되면 여기에 표시됩니다." />}
        {state === '오류' && <ErrorState error={new ApiError('server')} onRetry={() => setState('빈 상태')} />}
        {state === '오프라인' && <OfflineState onRetry={() => setState('로딩')} />}
      </Card>
      <SectionHeader title="알림과 확인" />
      <View style={styles.row}>
        <Button label="성공 알림" variant="secondary" onPress={() => showToast('저장했어요.', 'success')} />
        <Button label="정보 알림" variant="outline" onPress={() => showToast('정보 안내입니다.', 'info')} />
        <Button label="경고 알림" variant="outline" onPress={() => showToast('변경 내용을 확인해 주세요.', 'warning')} />
        <Button label="오류 알림" variant="outline" onPress={() => showToast('요청을 완료하지 못했어요.', 'error')} />
        <Button label="확인 창 열기" onPress={() => setDialog(true)} />
      </View>
      <ConfirmDialog visible={dialog} title="설정을 적용할까요?" message="Showcase에서 확인 동작을 시험합니다."
        confirmLabel="적용" onCancel={() => setDialog(false)} onConfirm={() => { setDialog(false); showToast('적용했어요.', 'success'); }} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  skeleton: { gap: spacing.md, paddingVertical: spacing.xl },
  long: { height: spacing.section, width: '80%' },
  short: { height: spacing.lg, width: '56%' },
});
