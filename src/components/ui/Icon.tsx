import { SymbolView, unstable_getMaterialSymbolSourceAsync, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Image, Platform, useWindowDimensions, type ImageSourcePropType } from 'react-native';

import { colors, icons } from '@/theme/tokens';

const symbols = {
  home: { ios: 'house', android: 'home' },
  dictionary: { ios: 'book', android: 'menu_book' },
  exam: { ios: 'checklist', android: 'assignment' },
  community: { ios: 'text.bubble', android: 'forum' },
  account: { ios: 'person.crop.circle', android: 'account_circle' },
  info: { ios: 'info.circle', android: 'info' },
  back: { ios: 'chevron.left', android: 'arrow_back' },
  next: { ios: 'chevron.right', android: 'chevron_right' },
  check: { ios: 'checkmark', android: 'check' },
  close: { ios: 'xmark', android: 'close' },
  search: { ios: 'magnifyingglass', android: 'search' },
  show: { ios: 'eye', android: 'visibility' },
  hide: { ios: 'eye.slash', android: 'visibility_off' },
  person: { ios: 'person', android: 'person' },
  empty: { ios: 'tray', android: 'inbox' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning' },
  offline: { ios: 'wifi.slash', android: 'wifi_off' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  tools: { ios: 'wrench.and.screwdriver', android: 'build' },
  code: { ios: 'chevron.left.forwardslash.chevron.right', android: 'code' },
  file: { ios: 'doc', android: 'description' },
} as const satisfies Record<string, { ios: SFSymbol; android: AndroidSymbol }>;

export type IconName = keyof typeof symbols;

const materialIcons = new Map<string, Promise<ImageSourcePropType | null>>();

function materialIcon(symbol: AndroidSymbol, size: number) {
  const key = symbol + '/' + size;
  const cached = materialIcons.get(key);
  if (cached) return cached;

  const source = unstable_getMaterialSymbolSourceAsync(symbol, size, '#FFFFFF').catch(() => null);
  materialIcons.set(key, source);
  void source.then(result => {
    if (!result) materialIcons.delete(key);
  });
  return source;
}

function AndroidBitmapIcon({ name, size, color }: { name: IconName; size: number; color: string }) {
  const [bitmap, setBitmap] = useState<{ name: IconName; size: number; source: ImageSourcePropType }>();
  useEffect(() => {
    let mounted = true;
    void materialIcon(symbols[name].android, size).then(source => {
      if (mounted && source) setBitmap({ name, size, source });
    });
    return () => { mounted = false; };
  }, [name, size]);

  // SymbolView's Android text grows with system text settings inside a fixed box.
  // Material Symbols' image API renders the glyph at the requested dp size.
  if (bitmap?.name === name && bitmap.size === size) {
    return <Image source={bitmap.source} style={{ width: size, height: size, tintColor: color }}
      accessible={false} importantForAccessibility="no" />;
  }
  return <NativeIcon name={name} size={size} color={color} />;
}

function NativeIcon({ name, size, color }: { name: IconName; size: number; color: string }) {
  return <SymbolView name={symbols[name]} size={size} tintColor={color} accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}

export function Icon({ name, size = icons.action, color = colors.textSecondary }: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const { fontScale } = useWindowDimensions();
  if (Platform.OS === 'android' && fontScale > 1) {
    return <AndroidBitmapIcon name={name} size={size} color={color} />;
  }
  return <NativeIcon name={name} size={size} color={color} />;
}
