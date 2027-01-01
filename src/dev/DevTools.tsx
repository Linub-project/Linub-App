import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/feedback/Toast';
import { Button } from '@/components/ui/Button';
import { colors, spacing } from '@/theme/tokens';
import { Showcase } from './Showcase';

export function DevTools() {
  const [active, setActive] = useState<'showcase' | 'spikes' | 'auth-storage' | 'auth-integration'>();
  const { bottom } = useSafeAreaInsets();
  const close = () => setActive(undefined);
  const showSpikes = process.env.EXPO_PUBLIC_LINUB_SPIKES === '1';
  const showAuth = process.env.EXPO_PUBLIC_APP_ENV === 'local' && process.env.EXPO_PUBLIC_LINUB_AUTH_FIXTURE === '1';
  let content = null;
  if (active === 'showcase') {
    content = <ToastProvider><Showcase onClose={close} /></ToastProvider>;
  }
  if (active === 'spikes' && showSpikes) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { SpikeHome } = require('../spikes/SpikeHome') as typeof import('../spikes/SpikeHome');
    content = <View style={[styles.spikes, { paddingBottom: bottom }]}><SpikeHome onClose={close} /></View>;
  }
  if (active === 'auth-storage' && showSpikes) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AuthStorageProbe } = require('./AuthStorageProbe') as typeof import('./AuthStorageProbe');
    content = <AuthStorageProbe onClose={close} />;
  }
  if (active === 'auth-integration' && showAuth) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AuthIntegrationProbe } = require('./AuthIntegrationProbe') as typeof import('./AuthIntegrationProbe');
    content = <AuthIntegrationProbe onClose={close} />;
  }

  return (
    <>
      <View style={styles.buttons}>
        {showAuth ? <Button label="Auth Integration" variant="outline" onPress={() => setActive('auth-integration')} /> : null}
        {process.env.EXPO_PUBLIC_LINUB_SHOWCASE === '1' ? (
          <Button label="UI Showcase" icon="tools" variant="outline" onPress={() => setActive('showcase')} />
        ) : null}
        {showSpikes ? <Button label="P0-T 검증" variant="outline" onPress={() => setActive('spikes')} /> : null}
        {showSpikes ? <Button label="인증 저장소 검증" variant="outline" onPress={() => setActive('auth-storage')} /> : null}
      </View>
      {content ? <Modal visible onRequestClose={close} statusBarTranslucent navigationBarTranslucent>{content}</Modal> : null}
    </>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  spikes: { flex: 1, backgroundColor: colors.background },
});
