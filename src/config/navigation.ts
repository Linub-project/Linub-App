import type { Href } from 'expo-router';

// SDK 58 generates /index for the grouped home file. The router matches its canonical URL at /.
export const homeHref = '/' as Href;
