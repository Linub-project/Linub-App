import { QueryClientProvider } from '@tanstack/react-query';
import { NavigationBar } from 'expo-navigation-bar';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { Appearance } from 'react-native';

import { ToastProvider } from '@/components/feedback/Toast';
import { createQueryClient } from '@/query/client';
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
  const [client] = useState(createQueryClient);
  useEffect(() => {
    Appearance.setColorScheme('light');
    return connectQueryLifecycle();
  }, []);

  return (
    <ThemeProvider value={theme}>
      <QueryClientProvider client={client}>
        <StatusBar style="dark" />
        <NavigationBar style="light" />
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
