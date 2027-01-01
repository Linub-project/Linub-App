import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

export function connectQueryLifecycle() {
  if (Platform.OS === 'web') return;
  const network = NetInfo.addEventListener(state => {
    onlineManager.setOnline(state.isConnected !== false && state.isInternetReachable !== false);
  });
  const app = AppState.addEventListener('change', state => focusManager.setFocused(state === 'active'));
  focusManager.setFocused(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  return () => {
    network();
    app.remove();
  };
}

function subscribeToNetwork(listener: () => void) {
  return onlineManager.subscribe(listener);
}

function isOnline() {
  return onlineManager.isOnline();
}

export function useIsOnline() {
  return useSyncExternalStore(subscribeToNetwork, isOnline, isOnline);
}
