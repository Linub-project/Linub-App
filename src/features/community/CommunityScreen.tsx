import { TabLanding } from '@/components/layout/TabLanding';
import { Text } from '@/components/ui/Text';
import { AuthAccessPanel } from '@/features/auth/components/AuthAccessPanel';
import { ProtectedContent } from '@/features/auth/context/AuthProvider';
import { colors } from '@/theme/tokens';

export function CommunityScreen() {
  return (
    <TabLanding title="커뮤니티" icon="community" description="리눅스 학습 질문과 이야기">
      <ProtectedContent fallback={<AuthAccessPanel destination="/community" />}>
        <Text color={colors.textMuted}>학습 질문과 이야기를 나눌 공간을 준비하고 있어요.</Text>
      </ProtectedContent>
    </TabLanding>
  );
}
