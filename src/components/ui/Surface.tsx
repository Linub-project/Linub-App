import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { border, colors, icons, layout, radius, spacing, tones, type Tone } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  return (
    <View style={[styles.badge, { backgroundColor: tones[tone].background }]}>
      <Text variant="caption" weight="semibold" color={tones[tone].foreground}>{label}</Text>
    </View>
  );
}

export function Chip({ label, selected, disabled, onPress }: {
  label: string; selected?: boolean; disabled?: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}>
      {selected && <Icon name="check" size={icons.inline} color={colors.primary} />}
      <Text variant="label" color={disabled ? colors.textDisabled : selected ? colors.primary : colors.textSecondary}>{label}</Text>
    </Pressable>
  );
}

export function Card({ style, ...props }: ViewProps) {
  return <View {...props} style={[styles.card, style]} />;
}

export function Divider() {
  return <View style={styles.divider} accessible={false} />;
}

export function SectionHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionText}>
        <Text variant="title" accessibilityRole="header">{title}</Text>
        {description ? <Text variant="label" weight="regular" color={colors.textMuted}>{description}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export function ListItem({ label, description, icon, trailing, onPress, accessibilityLabel, testID }: {
  label: string; description?: string; icon?: IconName; trailing?: ReactNode;
  onPress?: () => void; accessibilityLabel?: string; testID?: string;
}) {
  const content = (
    <>
      {icon && <View style={styles.rowIcon}><Icon name={icon} color={colors.primary} /></View>}
      <View style={styles.rowText}>
        <Text variant="label">{label}</Text>
        {description ? <Text variant="caption" color={colors.textMuted}>{description}</Text> : null}
      </View>
      {trailing ?? (onPress ? <Icon name="next" size={icons.inline} color={colors.textMuted} /> : null)}
    </>
  );

  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} testID={testID}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>{content}</Pressable>
  ) : <View style={styles.row} testID={testID}>{content}</View>;
}

export function Avatar({ label, uri, size = layout.touch }: { label: string; uri?: string; size?: number }) {
  const initial = Array.from(label.trim())[0]?.toLocaleUpperCase('ko-KR');
  return (
    <View style={[styles.avatar, { width: size, height: size }]} accessible accessibilityLabel={label}>
      {initial ? <Text accessible={false} variant="label" color={colors.primary}>{initial}</Text> : <Icon name="person" />}
      {uri ? <AvatarImage key={uri} uri={uri} /> : null}
    </View>
  );
}

function AvatarImage({ uri }: { uri: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? null : <Image accessible={false} source={{ uri }} recyclingKey={uri} contentFit="cover"
    style={StyleSheet.absoluteFill} onError={() => setFailed(true)} />;
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: radius.control, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  chip: {
    minHeight: layout.touch, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.control,
    borderWidth: border.standard, borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.primarySubtle, borderColor: colors.primary },
  pressed: { backgroundColor: colors.surfacePressed },
  card: { borderRadius: radius.card, borderWidth: border.standard, borderColor: colors.border, backgroundColor: colors.surface, padding: spacing.xl },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  section: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md, justifyContent: 'space-between' },
  sectionText: { flexGrow: 1, flexShrink: 1, gap: spacing.xs },
  row: { minHeight: layout.touch, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg, paddingHorizontal: spacing.md },
  rowText: { flex: 1, gap: spacing.xs },
  rowIcon: {
    width: layout.headerMark, height: layout.headerMark, borderRadius: radius.control,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySubtle,
  },
  avatar: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, overflow: 'hidden', backgroundColor: colors.primarySubtle },
});
