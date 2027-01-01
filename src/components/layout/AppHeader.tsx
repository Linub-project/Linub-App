import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, layout, spacing } from '@/theme/tokens';
import { IconButton } from '../ui/Button';
import { Text } from '../ui/Text';
import { useContentGutter } from './Screen';

const logo = require('@/assets/brand/logo.svg');

export function AppHeader({ title, onBack, actions }: { title?: string; onBack?: () => void; actions?: ReactNode }) {
  const paddingHorizontal = useContentGutter();
  return (
    <View style={styles.background}>
      <View style={[styles.bar, { paddingHorizontal }]}>
        {onBack ? <IconButton label="뒤로" icon="back" onPress={onBack} /> : null}
        {title ? <Text variant="title" accessibilityRole="header" style={styles.title}>{title}</Text> : (
          <View style={styles.brand}>
            <Image source={logo} style={styles.mark} contentFit="contain" accessible={false} />
            <Text variant="title" weight="bold" accessibilityRole="header">Linub</Text>
          </View>
        )}
        {actions}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  background: { backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  bar: {
    width: '100%', maxWidth: layout.contentMax, alignSelf: 'center', minHeight: layout.touch + spacing.md,
    paddingVertical: spacing.sm, gap: spacing.md, flexDirection: 'row', alignItems: 'center',
  },
  brand: { flex: 1, gap: spacing.md, alignItems: 'center', flexDirection: 'row' },
  mark: { width: layout.headerMark, height: layout.headerMark },
  title: { flex: 1 },
});
