import AsyncStorage from '@react-native-async-storage/async-storage';
import { uuid } from 'expo';
import * as SecureStore from 'expo-secure-store';

import type { SessionScope } from './sessionRecord';
import { createSessionStorage } from './sessionStorage';

const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const newLocalSessionId = uuid.v4;

export function createNativeSessionStorage(scope: SessionScope, namespace: 'service' | 'fixture') {
  return createSessionStorage({
    namespace, scope, newId: newLocalSessionId,
    local: { get: AsyncStorage.getItem, set: AsyncStorage.setItem },
    secure: {
      get: key => SecureStore.getItemAsync(key, options),
      set: (key, value) => SecureStore.setItemAsync(key, value, options),
      remove: key => SecureStore.deleteItemAsync(key, options),
    },
  });
}
