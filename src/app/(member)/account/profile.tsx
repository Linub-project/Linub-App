import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen } from '@/components/layout/Screen';
import { ProfileCard } from '@/features/account/ProfileCard';
import { ProtectedContent } from '@/features/auth/context/AuthProvider';
import { spacing } from '@/theme/tokens';

export default function ProfileRoute() {
  return (
    <ScrollScreen bottomInset header={<AppHeader title="프로필 상세" onBack={() => router.dismissTo('/account')} />}
      contentContainerStyle={styles.content} testID="member-profile-screen">
      <ProtectedContent><ProfileCard detail /></ProtectedContent>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.xl } });
