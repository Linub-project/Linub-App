import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export function Row({ children }: PropsWithChildren) {
  return <View style={styles.row}>{children}</View>;
}

export function Action({ label, onPress, active, disabled, testID }: {
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      testID={testID}
      disabled={disabled}
      style={[styles.button, active && styles.active, disabled && styles.disabled]}
      onPress={onPress}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

export function Result({ children, testID }: PropsWithChildren<{ testID?: string }>) {
  return (
    <Text accessibilityLiveRegion="polite" testID={testID} style={styles.result}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  button: { minHeight: 44, justifyContent: 'center', borderRadius: 6, backgroundColor: '#e5eaf1', paddingHorizontal: 8 },
  active: { backgroundColor: '#bfd7f4' },
  disabled: { opacity: 0.5 },
  label: { color: '#182940', fontWeight: '600' },
  result: { color: '#182940', paddingVertical: 4 },
});
