import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/context/AuthProvider';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AppProviders } from '@/providers/AppProviders';
import { colors } from '@/theme/tokens';
import { fontAssets } from '@/theme/typography';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = { initialRouteName: '(tabs)' };

function AppStack() {
  const reduced = useReducedMotion();
  const { canAccessProtected } = useAuth();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: reduced ? 'none' : 'default' }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />
      <Stack.Protected guard={canAccessProtected}>
        <Stack.Screen name="(member)" />
      </Stack.Protected>
      <Stack.Screen name="about" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const ready = fontsLoaded || Boolean(fontError);
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;

  return (
    <AppProviders>
      <AppStack />
    </AppProviders>
  );
}
