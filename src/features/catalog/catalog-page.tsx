import { usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { IconName } from '../../components/icon';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { Header, MobileNavigation } from '../../components/navigation';
import { palette, spacing } from '../../theme/tokens';

const sections = [
  { href: '/home', label: 'Trang đầu', icon: 'home' },
  { href: '/studio/frames', label: 'Khung ảnh', icon: 'filter_frames' },
  { href: '/guide', label: 'Cách chụp', icon: 'info' },
  { href: '/settings', label: 'Cài đặt', icon: 'lock' },
] as const satisfies readonly { href: string; label: string; icon: IconName }[];

export function CatalogPage({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { tablet } = useLayout();
  const sectionPath = pathname.startsWith('/studio/') ? '/studio/frames' : pathname;
  const items = sections.map(({ href, label, icon }) => ({
    label, icon, active: sectionPath === href,
    onPress: () => router.navigate(href),
  }));

  return <SafeAreaView style={styles.page}>
    <Header items={tablet ? items : undefined} />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <ResponsiveContainer style={styles.stack}>{children}</ResponsiveContainer>
    </ScrollView>
    {!tablet && <MobileNavigation items={items} />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  scroll: { paddingVertical: spacing.lg },
  stack: { gap: spacing.lg },
});
