import { router, useLocalSearchParams } from 'expo-router';

import { homeHref } from '@/config/navigation';
import { AboutScreen } from '@/features/account/AboutScreen';
import { aboutReturnPath } from '@/features/account/aboutReturnPath';

export default function AboutRoute() {
  const { from } = useLocalSearchParams<{ from?: string | string[] }>();
  return <AboutScreen onBack={() => {
    if (router.canGoBack()) router.back();
    else router.replace(aboutReturnPath(from) === '/account' ? '/account' : homeHref);
  }} />;
}
