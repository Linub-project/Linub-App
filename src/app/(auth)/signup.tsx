import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useToast } from '@/components/feedback/Toast';
import { homeHref } from '@/config/navigation';
import { useAuth } from '@/features/auth/context/AuthProvider';
import { readAuthDestination } from '@/features/auth/navigation/returnPath';
import { SignupScreen } from '@/features/auth/screens/SignupScreen';

export default function SignupRoute() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string | string[] }>();
  const destination = readAuthDestination(returnTo);
  const toast = useToast();
  const auth = useAuth();

  if (auth.canAccessProtected) return <Redirect href="/account" />;
  const login = () => router.replace({ pathname: '/login', params: { returnTo: destination } });
  return (
    <SignupScreen onBack={() => router.canGoBack() ? router.back() : router.replace(homeHref)}
      onLogin={login} onJoined={() => {
        toast('회원가입을 완료했어요. 새 계정으로 로그인해 주세요.', 'success');
        login();
      }} />
  );
}
