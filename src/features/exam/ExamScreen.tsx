import { TabLanding } from '@/components/layout/TabLanding';
import { Text } from '@/components/ui/Text';
import { AuthAccessPanel } from '@/features/auth/components/AuthAccessPanel';
import { ProtectedContent } from '@/features/auth/context/AuthProvider';
import { colors } from '@/theme/tokens';

export function ExamScreen() {
  return (
    <TabLanding title="시험" icon="exam" description="리눅스마스터 시험 준비">
      <ProtectedContent fallback={<AuthAccessPanel destination="/exam" />}>
        <Text color={colors.textMuted}>자유 문제 풀이와 모의시험을 준비하고 있어요.</Text>
      </ProtectedContent>
    </TabLanding>
  );
}
