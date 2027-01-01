import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { border, colors, layout, radius, spacing } from '@/theme/tokens';
import { textStyle } from '@/theme/typography';
import { Text } from './Text';

export type InputRef = ComponentRef<typeof TextInput>;

type Props = Omit<TextInputProps, 'editable'> & {
  label: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  ref?: Ref<InputRef>;
};

export function Input({ label, helperText, error, disabled = false, leading, trailing, ref,
  style, onFocus, onBlur, multiline, accessibilityLabel, accessibilityHint, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  const hint = error ?? helperText;
  return (
    <View style={styles.group}>
      <Text variant="label" accessible={false}>{label}</Text>
      <View style={[styles.frame, focused && styles.focused, error ? styles.invalid : undefined, disabled && styles.disabled]}>
        {leading}
        <TextInput
          {...props}
          ref={ref}
          multiline={multiline}
          editable={!disabled}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={accessibilityHint ?? hint}
          accessibilityState={{ ...props.accessibilityState, disabled }}
          placeholderTextColor={props.placeholderTextColor ?? colors.textMuted}
          selectionColor={props.selectionColor ?? colors.primary}
          keyboardAppearance={props.keyboardAppearance ?? 'light'}
          onFocus={event => { setFocused(true); onFocus?.(event); }}
          onBlur={event => { setFocused(false); onBlur?.(event); }}
          style={[textStyle('body'), styles.control, multiline && styles.multiline,
            disabled && styles.disabledText, style]}
        />
        {trailing}
      </View>
      {hint ? <Text variant="caption" color={error ? colors.danger : colors.textMuted}
        accessibilityLiveRegion={error ? 'polite' : 'none'}>{hint}</Text> : null}
    </View>
  );
}

export function TextArea(props: Omit<Props, 'multiline'>) {
  return <Input {...props} multiline numberOfLines={props.numberOfLines ?? 4} />;
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  frame: {
    borderColor: colors.controlBorder, borderWidth: border.standard, borderRadius: radius.control,
    backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.lg, gap: spacing.sm,
  },
  control: {
    color: colors.textPrimary, minWidth: 0, flex: 1, minHeight: layout.touch,
    paddingHorizontal: 0, paddingVertical: spacing.md,
  },
  multiline: { minHeight: 104, textAlignVertical: 'top' },
  focused: { borderColor: colors.focus, outlineColor: colors.focus, outlineWidth: border.standard },
  invalid: { borderColor: colors.danger, outlineColor: colors.danger },
  disabled: { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
  disabledText: { color: colors.textDisabled },
});
