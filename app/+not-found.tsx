import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorState } from '../src/components/feedback';
import { ResponsiveContainer } from '../src/components/layout';
import { palette } from '../src/theme/tokens';

export default function NotFound() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.screen}>
      <ResponsiveContainer style={styles.content}>
        <ErrorState title="Không tìm thấy trang" detail="Địa chỉ này có thể đã thay đổi."
          actionLabel="Về trang đầu" onAction={() => router.replace('/')} />
      </ResponsiveContainer>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', backgroundColor: palette.canvas },
  content: { maxWidth: 540 },
});
