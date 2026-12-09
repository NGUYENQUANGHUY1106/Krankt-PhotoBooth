import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { lazy, Suspense } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Loading } from '../../src/components/feedback';

const Camera = __DEV__ ? lazy(() => import('../../src/features/prototype/entry')) : null;
const Design = __DEV__ ? lazy(() => import('../../src/features/design-review/design-review-screen')) : null;
const Landing = __DEV__ ? lazy(() => import('../../src/features/landing/landing-screen')) : null;
const Session = __DEV__ ? lazy(() => import('../../src/features/auth/session-debug')) : null;

export default function DebugTool() {
  const { tool } = useLocalSearchParams<{ tool: string }>();
  const router = useRouter();
  if (!__DEV__) return <Redirect href="/" />;

  const close = () => router.replace('/');
  let content;
  switch (tool) {
    case 'camera':
      if (Camera) content = <SafeAreaView style={{ flex: 1 }}><Camera onClose={close} /></SafeAreaView>;
      break;
    case 'design':
      if (Design) content = <Design onClose={close} />;
      break;
    case 'landing':
      if (Landing) content = <Landing onAccount={close} accountLabel="Đăng nhập" />;
      break;
    case 'session':
      if (Session) content = <Session />;
      break;
  }
  return content ? <Suspense fallback={<Loading label="Đang tải công cụ kiểm thử" />}>{content}</Suspense>
    : <Redirect href="/" />;
}
