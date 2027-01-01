import { readEnvironment } from './environment.ts';

export function getEnvironment() {
  return readEnvironment(process.env.EXPO_PUBLIC_APP_ENV, process.env.EXPO_PUBLIC_API_BASE_URL, __DEV__);
}
