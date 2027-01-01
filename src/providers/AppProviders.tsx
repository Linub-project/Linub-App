import { QueryClientProvider } from '@tanstack/react-query';
import { NavigationBar } from 'expo-navigation-bar';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type PropsWithChildren } from 'react';
import { Appearance } from 'react-native';

import { ToastProvider } from '@/components/feedback/Toast';
import { AuthProvider } from '@/features/auth/context/AuthProvider';
import { getRuntimeAuth } from '@/features/auth/runtime';
import { appQueryClient } from '@/query/client';
import { connectQueryLifecycle } from '@/query/connectivity';
import { colors } from '@/theme/tokens';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.border,
    notification: colors.danger,
  },
};

export function AppProviders({ children }: PropsWithChildren) {
  const auth = getRuntimeAuth();
  useEffect(() => {
    Appearance.setColorScheme('light');
    return connectQueryLifecycle();
  }, []);

  return (
    <ThemeProvider value={theme}>
      <QueryClientProvider client={appQueryClient}>
        <StatusBar style="dark" />
        <NavigationBar style="light" />
        <AuthProvider application={auth}><ToastProvider>{children}</ToastProvider></AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
