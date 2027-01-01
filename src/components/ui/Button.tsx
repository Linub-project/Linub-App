import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { border, colors, icons, layout, radius, spacing } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

const variants = {
  primary: { background: colors.primary, foreground: colors.textOnPrimary, border: colors.primary, pressed: colors.primaryPressed },
  secondary: { background: colors.secondarySubtle, foreground: colors.info, border: colors.secondarySubtle, pressed: colors.secondaryPressed },
  outline: { background: colors.surface, foreground: colors.primary, border: colors.controlBorder, pressed: colors.primarySubtle },
  ghost: { background: 'transparent', foreground: colors.primary, border: 'transparent', pressed: colors.primarySubtle },
  danger: { background: colors.danger, foreground: colors.textOnPrimary, border: colors.danger, pressed: colors.dangerPressed },
} as const;

type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: keyof typeof variants;
  icon?: IconName;
  loading?: boolean;
};

export function Button({ label, variant = 'primary', icon, loading = false, disabled = false,
  style, accessibilityLabel, accessibilityState, ...props }: ButtonProps) {
  const locked = disabled || loading;
  const tone = variants[variant];
  const foreground = disabled ? colors.textDisabled : tone.foreground;
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ ...accessibilityState, disabled: locked, busy: loading }}
      disabled={locked}
      style={state => [
        styles.button,
        { backgroundColor: disabled ? colors.disabled : state.pressed ? tone.pressed : tone.background,
          borderColor: disabled ? colors.border : tone.border },
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={foreground} accessible={false} /> :
        icon ? <Icon name={icon} color={foreground} /> : null}
      <Text variant="label" color={foreground} style={styles.label}>{label}</Text>
    </Pressable>
  );
}

type IconButtonProps = Omit<PressableProps, 'children' | 'accessibilityLabel'> & {
  label: string;
  icon: IconName;
  size?: number;
};

export function IconButton({ label, icon, size = icons.action, style, disabled, accessibilityState,
  ...props }: IconButtonProps) {
  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, disabled }}
      style={state => [
        styles.iconButton,
        state.pressed && styles.iconPressed,
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <Icon name={icon} size={size} color={disabled ? colors.controlBorder : colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: layout.touch, paddingHorizontal: spacing.xl, paddingVertical: spacing.md,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.md,
    borderRadius: radius.control, borderWidth: border.standard,
  },
  label: { flexShrink: 1, textAlign: 'center' },
  iconButton: { minHeight: layout.touch, minWidth: layout.touch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  iconPressed: { backgroundColor: colors.surfacePressed },
});
