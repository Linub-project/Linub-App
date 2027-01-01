import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/features/auth/context/AuthProvider';
import { colors, radius, spacing } from '@/theme/tokens';

import { publicProfileImage } from './profileImage';

function Avatar({ uri }: { uri: string | null }) {
  const [failed, setFailed] = useState(false);
  return uri && !failed ? (
    <Image source={uri} style={styles.avatar} contentFit="cover" cachePolicy="none" onError={() => setFailed(true)}
      accessible accessibilityLabel="프로필 사진" />
  ) : (
    <View style={[styles.avatar, styles.fallback]} accessible accessibilityLabel="기본 프로필 이미지">
      <Icon name="person" size={24} color={colors.primary} />
    </View>
  );
}

export function ProfileCard({ detail }: { detail?: boolean }) {
  const { user, scope, isCertified, environment } = useAuth();
  if (!user || !scope) return null;
  const uri = publicProfileImage(environment, user.profileUrl);
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Avatar uri={uri} key={scope.generation + ':' + (uri ?? '')} />
        <View style={styles.identity}>
          <Text variant="title" accessibilityRole="header" testID="member-name">{user.nickname}</Text>
          <Text color={colors.textMuted}>{user.email}</Text>
        </View>
      </View>
      <Text style={styles.badge} color={isCertified ? colors.primary : colors.textMuted} testID="member-certification">
        {isCertified ? '자격증 인증 완료' : '자격증 미인증'}
      </Text>
      {detail ? (
        <View style={styles.intro}>
          <Text variant="label">자기소개</Text>
          <Text color={colors.textMuted}>{user.introduce?.trim() ? user.introduce : '등록된 소개가 없어요.'}</Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  identity: { flex: 1, minWidth: 0, gap: spacing.xs },
  avatar: { width: 52, height: 52, borderRadius: radius.round },
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySubtle },
  badge: { alignSelf: 'flex-start', paddingVertical: spacing.xs, paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceMuted, borderRadius: radius.control },
  intro: { gap: spacing.sm },
});
