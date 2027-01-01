import { isLoaded } from 'expo-font';
import { Platform, type TextStyle } from 'react-native';

export const fontAssets = {
  // Metro needs static asset references for the bundled fonts.
  'Pretendard-Regular': require('@/assets/fonts/pretendard/Pretendard-Regular.ttf'),
  'Pretendard-SemiBold': require('@/assets/fonts/pretendard/Pretendard-SemiBold.ttf'),
  'Pretendard-Bold': require('@/assets/fonts/pretendard/Pretendard-Bold.ttf'),
  'JetBrainsMono-Regular': require('@/assets/fonts/jetbrains-mono/JetBrainsMono-Regular.ttf'),
  'JetBrainsMono-Bold': require('@/assets/fonts/jetbrains-mono/JetBrainsMono-Bold.ttf'),
};

const aliases = { regular: 'Pretendard-Regular', semibold: 'Pretendard-SemiBold', bold: 'Pretendard-Bold' } as const;
const weights = { regular: '400', semibold: '600', bold: '700' } as const;

export type TextWeight = keyof typeof weights;

export const typography = {
  display: { fontSize: 36, lineHeight: 43, weight: 'bold' },
  heading: { fontSize: 28, lineHeight: 35, weight: 'bold' },
  title: { fontSize: 21, lineHeight: 28, weight: 'semibold' },
  body: { fontSize: 16, lineHeight: 24, weight: 'regular' },
  label: { fontSize: 14, lineHeight: 20, weight: 'semibold' },
  caption: { fontSize: 12, lineHeight: 18, weight: 'regular' },
  code: { fontSize: 14, lineHeight: 21, weight: 'regular' },
} as const satisfies Record<string, { fontSize: number; lineHeight: number; weight: TextWeight }>;

export type TextVariant = keyof typeof typography;

export function textStyle(variant: TextVariant, weight?: TextWeight): TextStyle {
  const token = typography[variant];
  const face = weight ?? token.weight;
  const fontFamily = variant === 'code' ? (face === 'regular' ? 'JetBrainsMono-Regular' : 'JetBrainsMono-Bold') : aliases[face];
  return {
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    ...(isLoaded(fontFamily) ? { fontFamily } : {
      fontFamily: variant === 'code' ? (Platform.OS === 'ios' ? 'Menlo' : 'monospace') : undefined,
      fontWeight: weights[face],
    }),
  };
}
