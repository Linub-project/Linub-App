import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/theme/tokens';

export function AuthForm({ title, description, onBack, testID, children }: PropsWithChildren<{
  title: string; description: string; onBack: () => void; testID: string;
}>) {
  return (
    <ScrollScreen keyboardAware bottomInset header={<AppHeader onBack={onBack} />}
      contentContainerStyle={styles.form} testID={testID}>
      <View style={styles.heading}>
        <Text variant="heading" accessibilityRole="header">{title}</Text>
        <Text color={colors.textMuted}>{description}</Text>
      </View>
      {children}
    </ScrollScreen>
  );
}

export function AuthNotice({ children, tone = 'error' }: PropsWithChildren<{ tone?: 'error' | 'info' }>) {
  return (
    <View style={[styles.notice, tone === 'info' && styles.info]}>
      <Text accessibilityLiveRegion="polite" color={tone === 'error' ? colors.danger : colors.textPrimary}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xl },
  heading: { gap: spacing.md, marginBottom: spacing.sm },
  notice: { padding: spacing.lg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control },
  info: { backgroundColor: colors.primarySubtle },
});
