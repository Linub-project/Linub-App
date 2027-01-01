import { Tabs } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, icons, layout, radius, spacing } from '@/theme/tokens';
import { typography } from '@/theme/typography';

const tabs = [
  { route: 'index', label: '홈', icon: 'home' },
  { route: 'dictionary', label: '사전', icon: 'dictionary' },
  { route: 'exam', label: '시험', icon: 'exam' },
  { route: 'community', label: '커뮤니티', icon: 'community' },
  { route: 'account', label: '내 정보', icon: 'account' },
] as const satisfies readonly { route: string; label: string; icon: IconName }[];

const longestLabel = Math.max(...tabs.map(tab => tab.label.length));

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  const labelWidth = width / tabs.length - spacing.md;
  const labelScaleLimit = Math.max(1, Math.min(1.6, labelWidth / (longestLabel * typography.caption.fontSize)));
  const labelScale = Math.min(fontScale, labelScaleLimit);
  return (
    <Tabs backBehavior="history" screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarHideOnKeyboard: true,
      tabBarLabelPosition: 'below-icon',
      tabBarStyle: [styles.bar, {
        height: layout.touch + spacing.md + Math.ceil(typography.caption.lineHeight * (labelScale - 1)) + insets.bottom,
      }],
      tabBarItemStyle: styles.item,
    }}>
      {tabs.map(tab => (
        <Tabs.Screen key={tab.route} name={tab.route} options={{
          title: tab.label,
          tabBarAccessibilityLabel: tab.label,
          tabBarButtonTestID: 'tab-' + tab.route,
          tabBarLabel: ({ focused }) => (
            <Text variant="caption" weight={focused ? 'bold' : 'regular'} color={focused ? colors.primary : colors.textMuted}
              maxFontSizeMultiplier={labelScaleLimit} numberOfLines={1} style={styles.label}>{tab.label}</Text>
          ),
          tabBarIcon: ({ focused }) => (
            <View style={[styles.icon, focused && styles.selected]}>
              <Icon name={tab.icon} size={icons.tab} color={focused ? colors.primary : colors.textMuted} />
            </View>
          ),
        }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderTopColor: colors.border, paddingTop: spacing.xs },
  item: { minWidth: 0 },
  icon: {
    width: 42, height: 28, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.control,
  },
  selected: { backgroundColor: colors.selected },
  label: { textAlign: 'center' },
});
