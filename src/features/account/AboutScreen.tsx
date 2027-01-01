import Constants from 'expo-constants';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import notices from '@/assets/fonts/licenses.json';
import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Divider, ListItem } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/theme/tokens';

export function AboutScreen({ onBack }: { onBack: () => void }) {
  const version = Constants.expoConfig?.version;
  const [showLicenses, setShowLicenses] = useState(false);
  return (
    <ScrollScreen bottomInset header={<AppHeader title="앱 정보" onBack={onBack} />} testID="about-stack">
      <View style={styles.intro}>
        <Text variant="heading" accessibilityRole="header">Linub</Text>
        <Text color={colors.textMuted}>리눅스를 배우고 리눅스마스터 시험을 준비하는 앱입니다.</Text>
      </View>
      {version ? (
        <View>
          <Divider />
          <ListItem label="앱 버전" trailing={<Text variant="label" color={colors.textMuted}>{version}</Text>} />
          <Divider />
        </View>
      ) : null}
      <Button label={showLicenses ? '폰트 라이선스 닫기' : '폰트 라이선스'}
        variant="outline" style={styles.licenseButton} accessibilityState={{ expanded: showLicenses }}
        onPress={() => setShowLicenses(value => !value)} />
      {showLicenses ? notices.map(notice => (
        <View key={notice.family} style={styles.notice}>
          <Text variant="label" accessibilityRole="header">{notice.family} {notice.version}</Text>
          <Text variant="caption" selectable color={colors.textMuted}>{notice.text}</Text>
        </View>
      )) : null}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.md, marginBottom: spacing.section },
  licenseButton: { alignSelf: 'flex-start', marginTop: spacing.xl },
  notice: { marginTop: spacing.xl, gap: spacing.md },
});
