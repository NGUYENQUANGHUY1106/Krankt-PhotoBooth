import { lazy, Suspense, useState } from 'react';
import { ActivityIndicator, Button, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../src/theme/colors';

const Prototype = __DEV__ ? lazy(() => import('../src/features/prototype/entry')) : null;

export default function Index() {
  const [open, setOpen] = useState(false);

  return (
    <SafeAreaView style={styles.screen}>
      {__DEV__ && Prototype && open ? (
        <Suspense fallback={<ActivityIndicator accessibilityLabel="Đang tải prototype" />}>
          <Prototype onClose={() => setOpen(false)} />
        </Suspense>
      ) : (
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>Krankt-PhotoBooth</Text>
          {__DEV__ && <Button title="Mở prototype B3.01" onPress={() => setOpen(true)} />}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  title: { color: colors.text, fontWeight: '700', fontSize: 30 },
});
