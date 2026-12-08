import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/actions';
import { Icon } from '../../components/icon';
import type { IconName } from '../../components/icon';
import { useLayout } from '../../components/layout';
import { palette, radius, spacing, type } from '../../theme/tokens';

const hero = require('../../../design/stitch/media/hero-desktop.jpg');

export function AuthLayout({ title, subtitle, icon = 'photo_camera', onBack, children }: {
  title: string; subtitle?: string; icon?: IconName; onBack?: () => void; children?: ReactNode;
}) {
  const { desktop } = useLayout();
  return <SafeAreaView style={styles.page}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <View style={[styles.layout, desktop && styles.desktop]}>
        {desktop && <Image source={hero} contentFit="cover" style={styles.art} accessible={false} />}
        <View style={[styles.form, desktop && styles.wideForm]}>
          {onBack && <View style={styles.back}><Button label="Quay lại" variant="tertiary" icon="arrow_back" onPress={onBack} /></View>}
          <View style={styles.emblem}><Icon name={icon} size={28} color={palette.primary} /></View>
          <Text accessibilityRole="header" aria-level={1} style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.copy}>{subtitle}</Text>}
          {children}
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

export function AuthMessage({ text, error = false }: { text?: string; error?: boolean }) {
  return text ? <Text accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite"
    style={[type.bodySmall, { color: error ? palette.error : palette.forest }]}>{text}</Text> : null;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  layout: { width: '100%', alignSelf: 'center', maxWidth: 480 },
  desktop: { flexDirection: 'row', maxWidth: 1140, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: palette.paper },
  art: { width: '50%', backgroundColor: palette.linen },
  form: { flex: 1, gap: spacing.md, minWidth: 0 },
  wideForm: { padding: spacing.section, justifyContent: 'center', minHeight: 600 },
  back: { alignSelf: 'flex-start' },
  emblem: { width: 56, height: 56, borderRadius: radius.pill, backgroundColor: palette.rose, alignItems: 'center', justifyContent: 'center' },
  title: { ...type.headline, color: palette.ink },
  copy: { ...type.body, color: palette.muted },
});
