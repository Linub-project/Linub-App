import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/hooks/useReducedMotion';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import { Button } from '../ui/Button';
import { Text } from '../ui/Text';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ visible, title, message, confirmLabel = '확인', destructive, onConfirm, onCancel }: Props) {
  const reduced = useReducedMotion();
  return (
    <Modal visible={visible} transparent animationType={reduced ? 'none' : 'fade'} statusBarTranslucent
      navigationBarTranslucent onRequestClose={onCancel}>
      <SafeAreaView style={styles.overlay}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.content} bounces={false}>
            <Text variant="title" accessibilityRole="header">{title}</Text>
            <Text color={colors.textMuted}>{message}</Text>
            <View style={styles.actions}>
              <Button label="취소" variant="outline" onPress={onCancel} style={styles.action} />
              <Button label={confirmLabel} variant={destructive ? 'danger' : 'primary'} onPress={onConfirm} style={styles.action} />
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.xl },
  dialog: { width: '100%', maxWidth: layout.dialogMax, maxHeight: '100%', backgroundColor: colors.surface, borderRadius: radius.dialog, overflow: 'hidden' },
  content: { padding: spacing.section, gap: spacing.xl },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm },
  action: { flexGrow: 1, flexBasis: 90 },
});
