import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, layout, spacing } from '@/theme/tokens';

type FrameProps = PropsWithChildren<{
  header?: ReactNode;
  bottomInset?: boolean;
  keyboardAware?: boolean;
}>;

function ScreenFrame({ header, bottomInset, keyboardAware, children }: FrameProps) {
  return (
    <SafeAreaView style={styles.frame} edges={bottomInset ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}>
      {header}
      {keyboardAware ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {children}
        </KeyboardAvoidingView>
      ) : children}
    </SafeAreaView>
  );
}

export function useContentGutter() {
  return useWindowDimensions().width >= layout.wideAt ? spacing.section : spacing.xl;
}

export function Screen({ children, ...frame }: FrameProps) {
  const paddingHorizontal = useContentGutter();
  return (
    <ScreenFrame {...frame}>
      <View style={[styles.content, styles.flex, { paddingHorizontal }]}>{children}</View>
    </ScreenFrame>
  );
}

type ScrollProps = FrameProps & Omit<ScrollViewProps, 'children'>;

export function ScrollScreen({ header, bottomInset, keyboardAware, children, contentContainerStyle, ...props }: ScrollProps) {
  const paddingHorizontal = useContentGutter();
  return (
    <ScreenFrame header={header} bottomInset={bottomInset} keyboardAware={keyboardAware}>
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="never" {...props}
        contentContainerStyle={[styles.content, styles.scrollContent, { paddingHorizontal }, contentContainerStyle]}>
        {children}
      </ScrollView>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { alignSelf: 'center', width: '100%', maxWidth: layout.contentMax },
  scrollContent: { paddingTop: spacing.xxl, paddingBottom: spacing.page, flexGrow: 1 },
});
