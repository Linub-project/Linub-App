import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { TabLanding } from '@/components/layout/TabLanding';
import { Button } from '@/components/ui/Button';
import { Divider, ListItem } from '@/components/ui/Surface';
import type { LogoutResult } from '@/features/auth/application';
import { logoutMessage } from '@/features/auth/authMessages';
import { AuthAccessPanel } from '@/features/auth/components/AuthAccessPanel';
import { AuthNotice } from '@/features/auth/components/AuthForm';
import { ProtectedContent, useAuth } from '@/features/auth/context/AuthProvider';

import { ProfileCard } from './ProfileCard';

export function AccountScreen() {
  const auth = useAuth();
  const working = useRef(false);
  const [confirm, setConfirm] = useState<number>();
  const [notice, setNotice] = useState<{ generation: number; result: LogoutResult }>();

  useFocusEffect(useCallback(() => () => { setConfirm(undefined); setNotice(undefined); }, []));

  async function logout() {
    if (working.current || confirm !== auth.generation || !auth.scope || !auth.canCommitProtected(auth.scope)) return;
    const nextGeneration = auth.generation + 1;
    working.current = true;
    setConfirm(undefined);
    setNotice(undefined);
    try {
      const result = await auth.logout();
      setNotice({ generation: nextGeneration, result });
    } finally {
      working.current = false;
    }
  }

  return (
    <TabLanding title="내 정보" icon="account" description={auth.canAccessProtected ? '계정과 자격 인증 상태를 확인할 수 있어요.' : '로그인하고 나의 정보를 확인해 보세요.'}>
      {notice && notice.generation === auth.generation ? (
        <AuthNotice tone={notice.result.local === 'unconfirmed' ? 'error' : 'info'}>
          {logoutMessage(notice.result)}
        </AuthNotice>
      ) : null}
      <ProtectedContent fallback={<AuthAccessPanel destination="/account" />}>
        <ProfileCard />
        <ListItem label="프로필 상세" icon="person" onPress={() => router.push('/account/profile')} />
        <Button label="로그아웃" variant="outline" onPress={() => setConfirm(auth.generation)} />
      </ProtectedContent>
      <Divider />
      <ListItem label="앱 정보" icon="info"
        onPress={() => router.push({ pathname: '/about', params: { from: 'account' } })} />
      <ConfirmDialog visible={auth.canAccessProtected && confirm === auth.generation} title="로그아웃할까요?"
        message="이 기기에서 로그아웃해요. 홈과 사전은 계속 이용할 수 있어요." confirmLabel="로그아웃"
        destructive onConfirm={() => void logout()} onCancel={() => setConfirm(undefined)} />
    </TabLanding>
  );
}
