import { router } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Card, Divider, ListItem } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/theme/tokens';

function DevelopmentTools() {
  if (__DEV__ && Platform.OS !== 'web' &&
    (!process.env.EXPO_PUBLIC_APP_ENV || process.env.EXPO_PUBLIC_APP_ENV === 'local') &&
    (process.env.EXPO_PUBLIC_LINUB_SHOWCASE === '1' || process.env.EXPO_PUBLIC_LINUB_SPIKES === '1' ||
      (process.env.EXPO_PUBLIC_APP_ENV === 'local' && process.env.EXPO_PUBLIC_LINUB_AUTH_FIXTURE === '1'))) {
    // Metro eliminates the guarded development module from release bundles.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DevTools } = require('../../dev/DevTools') as typeof import('../../dev/DevTools');
    return <DevTools />;
  }
  return null;
}

export function HomeScreen() {
  return (
    <ScrollScreen header={<AppHeader />} testID="home-screen">
      <View style={styles.content}>
        <View style={styles.intro}>
          <Text variant="display" accessibilityRole="header">리눅스 학습</Text>
          <Text color={colors.textMuted}>개념과 명령어를 익히고 리눅스마스터 시험을 준비하세요.</Text>
        </View>
        <Card style={styles.destinations}>
          <ListItem label="리눅스 사전" description="개념, 명령어와 파일" icon="dictionary"
            onPress={() => router.navigate('/dictionary')} />
          <Divider />
          <ListItem label="시험 준비" description="문제 풀이와 모의시험" icon="exam"
            onPress={() => router.navigate('/exam')} />
        </Card>
        <Button label="앱 정보" icon="info" variant="ghost" style={styles.info}
          onPress={() => router.push({ pathname: '/about', params: { from: 'home' } })} />
        <DevelopmentTools />
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.section },
  intro: { gap: spacing.md, marginTop: spacing.sm },
  destinations: { paddingVertical: 0, paddingHorizontal: spacing.md },
  info: { alignSelf: 'flex-start' },
});
