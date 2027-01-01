import { Modal, StyleSheet } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/theme/tokens';

import { PrivacyDocument } from './PrivacyDocument';
import { TermsDocument } from './TermsDocument';

export type SignupPolicy = 'terms' | 'privacy';

const policies = {
  terms: { title: '이용약관', Document: TermsDocument },
  privacy: { title: '개인정보처리방침', Document: PrivacyDocument },
};

export function SignupPolicyModal({ policy, onClose }: { policy: SignupPolicy; onClose: () => void }) {
  const { title, Document } = policies[policy];
  return (
    <Modal visible animationType="none" onRequestClose={onClose}>
      <ScrollScreen bottomInset header={<AppHeader title={title} onBack={onClose} />}
        contentContainerStyle={styles.document} testID="signup-policy">
        <Text variant="caption" color={colors.textMuted}>v0.1 · 시행일 2026.11.11</Text>
        <Document />
      </ScrollScreen>
    </Modal>
  );
}

const styles = StyleSheet.create({ document: { gap: spacing.section } });
