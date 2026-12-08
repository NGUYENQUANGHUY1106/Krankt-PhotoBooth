import { lazy, Suspense, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LandingScreen from '../src/features/landing/landing-screen';
import { colors } from '../src/theme/colors';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/features/auth/session';

const Prototype = __DEV__ ? lazy(() => import('../src/features/prototype/entry')) : null;
const DesignReview = __DEV__ ? lazy(() => import('../src/features/design-review/design-review-screen')) : null;

export default function Index() {
  const router = useRouter();
  const auth = useAuth();
  const [open, setOpen] = useState<'prototype' | 'review'>();

  if (__DEV__ && Prototype && open === 'prototype') {
    return (
      <SafeAreaView style={styles.screen}>
        <Suspense fallback={<ActivityIndicator accessibilityLabel="Đang tải prototype" />}>
          <Prototype onClose={() => setOpen(undefined)} />
        </Suspense>
      </SafeAreaView>
    );
  }
  if (__DEV__ && DesignReview && open === 'review') {
    return (
      <Suspense fallback={<ActivityIndicator accessibilityLabel="Đang tải bản duyệt UI" />}>
        <DesignReview onClose={() => setOpen(undefined)} />
      </Suspense>
    );
  }
  return <LandingScreen
    onAccount={() => router.push(auth.recovery ? '/reset-password' : auth.session ? '/home' : '/login')}
    accountLabel={auth.session ? 'Tài khoản' : 'Đăng nhập'}
    onPrototype={__DEV__ ? () => setOpen('prototype') : undefined}
    onReview={__DEV__ ? () => setOpen('review') : undefined}
  />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
