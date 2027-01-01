import { Pressable, StyleSheet, Switch as NativeSwitch, View, type SwitchProps } from 'react-native';

import { border, colors, icons, layout, radius, spacing } from '@/theme/tokens';
import { Icon } from './Icon';
import { Text } from './Text';

type ChoiceProps = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  testID?: string;
};

function Choice({ label, checked, disabled, testID, role, onPress }: ChoiceProps & {
  role: 'checkbox' | 'radio';
  onPress: () => void;
}) {
  const radio = role === 'radio';
  return (
    <Pressable
      testID={testID} accessibilityRole={role} accessibilityLabel={label}
      accessibilityState={{ checked, disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.mark, radio && styles.round, checked && (radio ? styles.radioSelected : styles.checked),
        disabled && styles.disabledMark]}>
        {checked && (radio ? <View style={styles.dot} /> : <Icon name="check" size={icons.inline} color={colors.textOnPrimary} />)}
      </View>
      <Text color={disabled ? colors.textDisabled : colors.textPrimary} style={styles.label}>{label}</Text>
    </Pressable>
  );
}

export function Checkbox({ onChange, checked, ...props }: ChoiceProps & { onChange: (checked: boolean) => void }) {
  return <Choice {...props} role="checkbox" checked={checked} onPress={() => onChange(!checked)} />;
}

export function Radio({ onSelect, ...props }: ChoiceProps & { onSelect: () => void }) {
  return <Choice {...props} role="radio" onPress={onSelect} />;
}

export function Switch({ label, disabled, ...props }: SwitchProps & { label: string }) {
  return (
    <View style={styles.row}>
      <Text color={disabled ? colors.textDisabled : colors.textPrimary} style={styles.label} accessible={false}>{label}</Text>
      <NativeSwitch
        trackColor={{ false: colors.border, true: colors.primary }}
        ios_backgroundColor={colors.border}
        {...props} disabled={disabled} accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: layout.touch, paddingVertical: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  label: { flex: 1 },
  pressed: { backgroundColor: colors.surfaceMuted },
  mark: {
    width: icons.action, height: icons.action, borderRadius: spacing.xs, borderWidth: border.standard,
    borderColor: colors.controlBorder, alignItems: 'center', justifyContent: 'center',
  },
  round: { borderRadius: radius.round },
  checked: { backgroundColor: colors.primary, borderColor: colors.primary },
  radioSelected: { borderWidth: border.focus, borderColor: colors.primary },
  dot: { width: spacing.md, height: spacing.md, borderRadius: radius.round, backgroundColor: colors.primary },
  disabledMark: { opacity: 0.55 },
});
