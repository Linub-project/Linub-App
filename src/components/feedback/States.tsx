import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View, type ViewProps } from 'react-native';

import type { ApiError } from '@/api/errors';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { colors, icons, motion, radius, spacing } from '@/theme/tokens';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { Text } from '../ui/Text';

export function LoadingIndicator({ label = '불러오는 중' }: { label?: string }) {
  return (
    <View style={styles.loading} accessible accessibilityLabel={label} accessibilityState={{ busy: true }}>
      <ActivityIndicator color={colors.primary} />
      <Text variant="label" color={colors.textMuted}>{label}</Text>
    </View>
  );
}

export function Skeleton({ style, ...props }: Omit<ViewProps, 'children'>) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    opacity.setValue(1);
    if (reduced) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 0.48, duration: motion.skeleton, useNativeDriver: true, isInteraction: false }),
      Animated.timing(opacity, { toValue: 1, duration: motion.skeleton, useNativeDriver: true, isInteraction: false }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [opacity, reduced]);

  return <Animated.View {...props} accessible={false} importantForAccessibility="no-hide-descendants"
    style={[styles.skeleton, style, { opacity }]} />;
}

type StateProps = { title: string; description?: string; action?: ReactNode };

function StatePanel({ icon, title, description, action }: StateProps & { icon: IconName }) {
  return (
    <View style={styles.state}>
      <View style={styles.symbol}><Icon name={icon} size={icons.state} color={colors.primary} /></View>
      <Text accessibilityRole="header" variant="title" style={styles.center}>{title}</Text>
      {description ? <Text color={colors.textMuted} style={styles.center}>{description}</Text> : null}
      {action}
    </View>
  );
}

export function EmptyState(props: StateProps) {
  return <StatePanel {...props} icon="empty" />;
}

export function ErrorState({ error, title, description, action, onRetry }: {
  error?: ApiError; title?: string; description?: string; action?: ReactNode; onRetry?: () => void;
}) {
  const heading = error?.kind === 'authentication' ? '로그인이 필요해요'
    : error?.kind === 'forbidden' ? '접근 권한이 없어요'
    : error?.kind === 'not-found' ? '정보를 찾을 수 없어요'
    : '불러오지 못했어요';
  return <StatePanel icon="warning" title={title ?? heading} description={description ?? error?.message}
    action={action ?? (onRetry ? <Button label="다시 시도" icon="refresh" variant="outline" onPress={onRetry} /> : null)} />;
}

export function OfflineState({ onRetry }: { onRetry?: () => void }) {
  return <StatePanel icon="offline" title="오프라인 상태예요"
    description="인터넷 연결을 확인해 주세요."
    action={onRetry ? <Button label="다시 시도" icon="refresh" variant="outline" onPress={onRetry} /> : undefined} />;
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.md, padding: spacing.xl },
  skeleton: { borderRadius: radius.control, backgroundColor: colors.border },
  state: { alignItems: 'center', gap: spacing.lg, padding: spacing.section },
  symbol: { padding: spacing.lg, backgroundColor: colors.primarySubtle, borderRadius: radius.card },
  center: { textAlign: 'center' },
});
