import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, icons, radius, spacing } from '@/theme/tokens';
import { Icon, type IconName } from '../ui/Icon';
import { Text } from '../ui/Text';
import { AppHeader } from './AppHeader';
import { ScrollScreen } from './Screen';

export function TabLanding({ title, description, icon, children }: PropsWithChildren<{
  title: string; description: string; icon: IconName;
}>) {
  return (
    <ScrollScreen header={<AppHeader />}>
      <View style={styles.content}>
        <View style={styles.symbol}><Icon name={icon} color={colors.primary} size={icons.state} /></View>
        <Text variant="heading" accessibilityRole="header">{title}</Text>
        <Text color={colors.textMuted}>{description}</Text>
        {children}
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  symbol: { alignSelf: 'flex-start', borderRadius: radius.card, backgroundColor: colors.primarySubtle, padding: spacing.lg },
});
