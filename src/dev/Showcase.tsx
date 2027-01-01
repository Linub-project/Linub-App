import { isLoaded } from 'expo-font';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { ScrollScreen, useContentGutter } from '@/components/layout/Screen';
import { Chip, SectionHeader } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { border, colors, layout, radius, spacing } from '@/theme/tokens';
import { fontAssets, typography, type TextVariant } from '@/theme/typography';
import { formatFileSize, formatServerDateTime } from '@/utils/format';
import { ControlShowcase } from './ControlShowcase';
import { FeedbackShowcase } from './FeedbackShowcase';

const panels = ['토큰', '입력과 선택', '상태와 피드백'] as const;
const swatches = ['primary', 'secondary', 'background', 'surfaceMuted', 'textPrimary', 'textMuted',
  'success', 'warning', 'danger', 'info'] as const;

export function Showcase({ onClose }: { onClose: () => void }) {
  const [panel, setPanel] = useState<typeof panels[number]>('토큰');
  const paddingHorizontal = useContentGutter();
  const header = (
    <>
      <AppHeader title="UI Showcase" onBack={onClose} />
      <View style={[styles.row, styles.nav, { paddingHorizontal }]}>
        {panels.map(item => <Chip key={item} label={item} selected={item === panel} onPress={() => setPanel(item)} />)}
      </View>
    </>
  );
  return (
    <ScrollScreen key={panel} testID="linub-p1-showcase" keyboardAware bottomInset header={header}>
      <View style={styles.content}>
        {panel === '토큰' ? <Tokens /> : panel === '입력과 선택' ? <ControlShowcase /> : <FeedbackShowcase />}
      </View>
    </ScrollScreen>
  );
}

function Tokens() {
  const loaded = Object.keys(fontAssets).filter(isLoaded).length;
  return (
    <>
      <SectionHeader title="색상" />
      <View style={styles.row}>
        {swatches.map(name => (
          <View key={name} style={styles.swatch}>
            <View style={[styles.sample, { backgroundColor: colors[name] }]} />
            <Text variant="caption" weight="semibold">{name}</Text>
            <Text variant="caption" color={colors.textMuted}>{colors[name]}</Text>
          </View>
        ))}
      </View>
      <SectionHeader title="타이포그래피" description={'Pretendard · JetBrains Mono · ' + loaded + '/5 로드'} />
      <View style={styles.textSamples}>
        {(Object.keys(typography) as TextVariant[]).map(variant => (
          <View key={variant} style={styles.textSample}>
            <Text variant="caption" color={colors.textMuted}>{variant}</Text>
            <Text variant={variant} color={variant === 'code' ? colors.textOnPrimary : colors.textPrimary}
              style={variant === 'code' && styles.code}>
              {variant === 'code' ? 'ls -l /etc  0123456789' : '리눅스 학습 Aa 0123'}
            </Text>
          </View>
        ))}
        <Text variant="caption" color={colors.textMuted}>
          {formatServerDateTime('2026-12-31T23:50:00')} · {formatFileSize(1_536_000)}
        </Text>
      </View>
      <SectionHeader title="간격과 모서리" />
      <View style={styles.row}>
        {Object.values(spacing).map(size => (
          <View key={size} style={styles.spacingSample}>
            <View style={[styles.measure, { width: size }]} />
            <Text variant="caption">{size}</Text>
          </View>
        ))}
      </View>
      <View style={styles.row}>
        {[radius.control, radius.card, radius.dialog].map(value => (
          <View key={value} style={[styles.radiusSample, { borderRadius: value }]}><Text variant="label">{value}</Text></View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.section },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  nav: { width: '100%', maxWidth: layout.contentMax, alignSelf: 'center', paddingTop: spacing.lg },
  swatch: { flexGrow: 1, flexBasis: 94, gap: spacing.xs, paddingBottom: spacing.sm },
  sample: { height: 32, borderRadius: radius.control, borderColor: colors.border, borderWidth: border.standard },
  textSamples: { gap: spacing.lg },
  textSample: { gap: spacing.xs },
  code: { backgroundColor: colors.terminal, borderRadius: radius.control, padding: spacing.lg },
  spacingSample: { alignItems: 'center', gap: spacing.xs, minWidth: 26 },
  measure: { height: spacing.md, backgroundColor: colors.primary },
  radiusSample: {
    minWidth: 56, minHeight: 46, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceMuted, borderWidth: border.standard, borderColor: colors.controlBorder,
  },
});
