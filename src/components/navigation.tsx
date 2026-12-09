import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { Icon } from './icon';
import type { IconName } from './icon';
import { ResponsiveContainer } from './layout';
import { palette, radius, spacing, touchTarget, type } from '../theme/tokens';

export type NavigationItem = {
  label: string;
  icon: IconName;
  onPress: () => void;
  active?: boolean;
};

function NavAction({ item, compact = false }: { item: NavigationItem; compact?: boolean }) {
  const foreground = item.active ? palette.primary : palette.ink;
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      aria-current={Platform.OS === 'web' && item.active ? 'location' : undefined}
      accessibilityState={Platform.OS === 'web' ? undefined : { selected: Boolean(item.active) }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPress={item.onPress}
      style={({ pressed }) => [
        styles.navAction, compact && styles.compactAction,
        item.active && styles.current, pressed && styles.pressed, focused && styles.focused,
      ]}
    >
      {compact && <Icon name={item.icon} size={20} color={foreground} />}
      <Text style={[compact ? type.labelSmall : type.label, styles.navLabel, { color: foreground }]}>{item.label}</Text>
    </Pressable>
  );
}

export function Header({ title = 'Krankt-PhotoBooth', items = [], leading, trailing }: {
  title?: string; items?: NavigationItem[]; leading?: ReactNode; trailing?: ReactNode;
}) {
  return (
    <View style={styles.headerSurface}>
      <ResponsiveContainer style={styles.header}>
        <View style={styles.brand}>
          {leading ?? <View style={styles.logo}><Icon name="photo_camera" size={22} color={palette.onPrimary} /></View>}
          <Text style={[type.titleSmall, styles.brandText]}>{title}</Text>
        </View>
        {items.length > 0 && (
          <View role="navigation" accessibilityLabel="Điều hướng chính" style={styles.horizontalNav}>
            {items.map((item) => <NavAction key={item.label} item={item} />)}
          </View>
        )}
        {trailing}
      </ResponsiveContainer>
    </View>
  );
}

export function Footer({ children }: { children?: ReactNode }) {
  return (
    <View role="contentinfo" style={styles.footerSurface}>
      <ResponsiveContainer style={styles.footer}>
        <Text style={[type.label, styles.brandText]}>Krankt-PhotoBooth</Text>
        {children}
      </ResponsiveContainer>
    </View>
  );
}

export function Sidebar({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View role="complementary" accessibilityLabel={title} style={styles.sidebar}>
      <Text accessibilityRole="header" style={[type.titleSmall, styles.brandText]}>{title}</Text>
      {children}
    </View>
  );
}

export function MobileNavigation({ items }: { items: NavigationItem[] }) {
  return (
    <View role="navigation" accessibilityLabel="Điều hướng chính" style={styles.mobileNav}>
      {items.map((item) => <NavAction key={item.label} item={item} compact />)}
    </View>
  );
}

const styles = StyleSheet.create({
  headerSurface: { backgroundColor: palette.paper, borderBottomWidth: 1, borderColor: palette.border },
  header: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1, minWidth: 0 },
  logo: {
    width: 40, height: 40, flexShrink: 0, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.pill, backgroundColor: palette.primary,
  },
  brandText: { color: palette.ink, flexShrink: 1 },
  horizontalNav: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  mobileNav: {
    flexDirection: 'row', gap: spacing.xs, padding: spacing.sm, backgroundColor: palette.paper,
    borderTopWidth: 1, borderColor: palette.border,
  },
  navAction: { minHeight: touchTarget, minWidth: touchTarget, justifyContent: 'center', alignItems: 'center',
    gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill },
  compactAction: { flex: 1, minWidth: 0, paddingHorizontal: spacing.xs, borderRadius: radius.base, minHeight: 56 },
  navLabel: { textAlign: 'center' },
  current: { backgroundColor: palette.rose },
  pressed: { backgroundColor: palette.cream },
  focused: { outlineColor: palette.forest, outlineWidth: 2, outlineStyle: 'solid' },
  sidebar: { minWidth: 0, gap: spacing.md, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg,
    padding: spacing.md, backgroundColor: palette.paper },
  footerSurface: { backgroundColor: palette.cream, borderTopWidth: 1, borderColor: palette.border },
  footer: { paddingVertical: spacing.lg, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.md },
});
