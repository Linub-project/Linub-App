import { Children, cloneElement, isValidElement, type PropsWithChildren, type ReactElement } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/theme/tokens';

export function Section({ children }: PropsWithChildren) {
  return <View style={styles.section}>{children}</View>;
}

export function Title({ children }: PropsWithChildren) {
  return <Text variant="title" accessibilityRole="header">{children}</Text>;
}

export function SubTitle({ children }: PropsWithChildren) {
  return <Text weight="bold" accessibilityRole="header">{children}</Text>;
}

export function Content({ children }: PropsWithChildren) {
  return <Text>{children}</Text>;
}

type ItemProps = PropsWithChildren<{ marker?: string }>;

function List({ children, ordered }: PropsWithChildren<{ ordered?: boolean }>) {
  return (
    <View style={styles.section}>
      {Children.map(children, (child, index) => isValidElement(child)
        ? cloneElement(child as ReactElement<ItemProps>, { marker: ordered ? (index + 1) + '.' : '•' })
        : child)}
    </View>
  );
}
export function Ol(props: PropsWithChildren) { return <List {...props} ordered />; }
export function Ul(props: PropsWithChildren) { return <List {...props} />; }
export function Oli({ children, marker }: ItemProps) {
  return (
    <View style={styles.item}>
      <Text>{marker}</Text>
      <Text style={styles.itemText}>{children}</Text>
    </View>
  );
}
export const Uli = Oli;

export function Table({ children }: PropsWithChildren) {
  return (
    <ScrollView horizontal style={styles.table} nestedScrollEnabled accessibilityLabel="표, 가로로 스크롤할 수 있어요">
      <View>{children}</View>
    </ScrollView>
  );
}
export function Tr({ children }: PropsWithChildren) {
  return <View style={styles.row}>{children}</View>;
}
export function Th({ children }: PropsWithChildren) {
  return <Text weight="bold" accessibilityRole="header" style={[styles.cell, styles.header]}>{children}</Text>;
}
export function Td({ children }: PropsWithChildren) {
  return <Text style={styles.cell}>{children}</Text>;
}

export function Link({ href, children }: PropsWithChildren<{ href: string }>) {
  return <Text accessibilityRole="link" color={colors.primary} style={styles.link}
    onPress={() => { void Linking.openURL(href).catch(() => {}); }}>{children}</Text>;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  item: { flexDirection: 'row', gap: spacing.md },
  itemText: { flex: 1 },
  table: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row' },
  cell: { width: 184, padding: spacing.lg, borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  header: { backgroundColor: colors.surfaceMuted },
  link: { textDecorationLine: 'underline' },
});
