import { router } from 'expo-router';

import { TabLanding } from '@/components/layout/TabLanding';
import { Divider, ListItem } from '@/components/ui/Surface';

export function AccountScreen() {
  return (
    <TabLanding title="내 정보" icon="account" description="현재 비회원으로 이용 중이에요.">
      <Divider />
      <ListItem label="앱 정보" icon="info"
        onPress={() => router.push({ pathname: '/about', params: { from: 'account' } })} />
    </TabLanding>
  );
}
