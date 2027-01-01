import { Text as NativeText, type TextProps } from 'react-native';

import { colors } from '@/theme/tokens';
import { textStyle, type TextVariant, type TextWeight } from '@/theme/typography';

type Props = TextProps & {
  variant?: TextVariant;
  weight?: TextWeight;
  color?: string;
};

export function Text({ variant = 'body', weight, color = colors.textPrimary, style, ...props }: Props) {
  return <NativeText {...props} style={[textStyle(variant, weight), { color }, style]} />;
}
