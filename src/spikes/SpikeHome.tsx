import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DownloadSpike } from './fileTransfer/DownloadSpike';
import { PickerSpike } from './fileTransfer/PickerSpike';
import { purgeAbandonedTransfers } from './fileTransfer/tempFiles';
import { GraphSpike } from './graph/GraphSpike';
import { PrivateImageSpike } from './privateImage/PrivateImageSpike';
import { SecureSpike } from './secureStorage/SecureSpike';
import { StudySpike } from './studyRecovery/StudySpike';
import { Action, Result, Row } from './SpikeControls';

const panels = ['그래프', '학습', '보안', '선택', '다운로드', '비공개'] as const;
type Panel = typeof panels[number];
const examples = { 학습: StudySpike, 보안: SecureSpike, 선택: PickerSpike, 다운로드: DownloadSpike, 비공개: PrivateImageSpike };

export function SpikeHome({ onClose }: { onClose?: () => void } = {}) {
  const [panel, setPanel] = useState<Panel>('그래프');
  const Example = panel === '그래프' ? undefined : examples[panel];

  useEffect(purgeAbandonedTransfers, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <Result testID="p0t-home">Linub P0-T · Android/iOS 개발 검증</Result>
        {onClose && <Row><Action label="P0-T 닫기" onPress={onClose} /></Row>}
        <Row>
          {panels.map((item, index) => <Action key={item} label={item} active={panel === item} testID={'p0t-panel-' + index} onPress={() => setPanel(item)} />)}
        </Row>
        {Example ? (
          <ScrollView contentContainerStyle={styles.content} key={panel}>
            <Example />
          </ScrollView>
        ) : (
          <View style={styles.graph}><GraphSpike /></View>
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  safe: { flex: 1, paddingHorizontal: 12, gap: 8 },
  content: { gap: 8, paddingBottom: 30 },
  graph: { flex: 1, marginBottom: 4 },
});
