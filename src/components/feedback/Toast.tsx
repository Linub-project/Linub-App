import { createContext, useContext, useEffect, useReducer, useRef, type PropsWithChildren } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { border, colors, layout, motion, radius, shadow, spacing, tones } from '@/theme/tokens';
import { IconButton } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { Text } from '../ui/Text';

type Kind = 'success' | 'info' | 'warning' | 'error';
type Toast = { id: number; text: string; kind: Kind };
type Action = { type: 'show'; toast: Toast } | { type: 'dismiss'; id: number };

const appearance = {
  success: { icon: 'check', tone: tones.success },
  info: { icon: 'info', tone: tones.info },
  warning: { icon: 'warning', tone: tones.warning },
  error: { icon: 'warning', tone: tones.danger },
} as const satisfies Record<Kind, { icon: IconName; tone: typeof tones[keyof typeof tones] }>;

const ToastContext = createContext<((text: string, kind: Kind) => void) | null>(null);

function reduce(queue: Toast[], action: Action) {
  if (action.type === 'dismiss') return queue.filter(toast => toast.id !== action.id);
  if (queue.some(toast => toast.text === action.toast.text && toast.kind === action.toast.kind)) return queue;
  return [...queue.slice(0, 3), action.toast];
}

export function ToastProvider({ children }: PropsWithChildren) {
  const [queue, dispatch] = useReducer(reduce, []);
  const nextId = useRef(0);
  const visible = queue[0];
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible) return;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(visible.text);
    const timer = setTimeout(() => dispatch({ type: 'dismiss', id: visible.id }), motion.toast);
    return () => clearTimeout(timer);
  }, [visible]);

  function show(text: string, kind: Kind) {
    if (text.trim()) dispatch({ type: 'show', toast: { id: ++nextId.current, text, kind } });
  }

  const style = visible ? appearance[visible.kind] : undefined;
  return (
    <ToastContext.Provider value={show}>
      {children}
      {visible && style ? (
        <View pointerEvents="box-none" style={[styles.overlay, { top: insets.top + spacing.md,
          paddingLeft: insets.left + spacing.xl, paddingRight: insets.right + spacing.xl }]}>
          <View style={styles.toast} testID="toast">
            <Icon name={style.icon} color={style.tone.foreground} />
            <Text accessibilityLiveRegion="polite" variant="label" style={styles.text}>{visible.text}</Text>
            <IconButton label="알림 닫기" icon="close" onPress={() => dispatch({ type: 'dismiss', id: visible.id })} />
          </View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast requires ToastProvider.');
  return show;
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 2 },
  toast: {
    flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: layout.dialogMax,
    gap: spacing.md, paddingLeft: spacing.lg, borderWidth: border.standard, borderColor: colors.border,
    backgroundColor: colors.surface, borderRadius: radius.control, ...shadow.elevated,
  },
  text: { flex: 1, paddingVertical: spacing.md },
});
