import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/feedback/States';
import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { homeHref } from '@/config/navigation';
import { spacing } from '@/theme/tokens';

export default function NotFound() {
  const canGoBack = router.canGoBack();
  return (
    <ScrollScreen header={<AppHeader title="페이지 안내" onBack={canGoBack ? () => router.back() : undefined} />} bottomInset>
      <EmptyState title="페이지를 찾을 수 없어요" description="주소를 확인하거나 홈에서 다시 시작해 주세요."
        action={<View style={styles.actions}>
          <Button label="홈으로 이동" onPress={() => router.replace(homeHref)} />
          {canGoBack ? <Button label="이전 화면" variant="outline" onPress={() => router.back()} /> : null}
        </View>} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.md, alignSelf: 'stretch' } });
