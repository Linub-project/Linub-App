import { router, useLocalSearchParams } from 'expo-router';

import { homeHref } from '@/config/navigation';
import { readAuthDestination } from '@/features/auth/navigation/returnPath';
import { LoginScreen } from '@/features/auth/screens/LoginScreen';

export default function LoginRoute() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string | string[] }>();
  const destination = readAuthDestination(returnTo);

  return (
    <LoginScreen
      onBack={() => router.canGoBack() ? router.back() : router.replace(homeHref)}
      onSignup={() => router.replace({ pathname: '/signup', params: { returnTo: destination } })}
      onComplete={() => {
        if (destination === '/account/profile') {
          router.dismissTo('/account');
          router.push('/account/profile');
        } else {
          router.dismissTo(destination === '/' ? homeHref : destination);
        }
      }}
      onAlreadySignedIn={() => router.dismissTo(
        destination === '/' || destination === '/account/profile' ? '/account' : destination,
      )}
    />
  );
}
