import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { runtimeState } from '@/runtimeState';

const { readinessListeners } = runtimeState;

export function connectQueryLifecycle() {
  if (Platform.OS === 'web') return;
  const network = NetInfo.addEventListener(state => {
    onlineManager.setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    if (!runtimeState.networkReady && (state.isConnected !== null || state.isInternetReachable !== null)) {
      runtimeState.networkReady = true;
      readinessListeners.forEach(listener => listener());
    }
  });
  const app = AppState.addEventListener('change', state => focusManager.setFocused(state === 'active'));
  focusManager.setFocused(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  return () => {
    network();
    app.remove();
  };
}

export const authLifecycle = {
  get: () => ({
    ready: runtimeState.networkReady || Platform.OS === 'web',
    active: focusManager.isFocused(),
    online: onlineManager.isOnline(),
  }),
  subscribe(listener: () => void) {
    readinessListeners.add(listener);
    const unsubscribeFocus = focusManager.subscribe(listener);
    const unsubscribeOnline = onlineManager.subscribe(listener);
    return () => {
      readinessListeners.delete(listener);
      unsubscribeFocus();
      unsubscribeOnline();
    };
  },
};

function subscribeToNetwork(listener: () => void) {
  return onlineManager.subscribe(listener);
}

function isOnline() {
  return onlineManager.isOnline();
}

export function useIsOnline() {
  return useSyncExternalStore(subscribeToNetwork, isOnline, isOnline);
}
