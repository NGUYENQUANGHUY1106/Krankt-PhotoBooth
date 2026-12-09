import { Image } from 'expo-image';
import type { ImageProps } from 'expo-image';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Button } from './actions';
import { Icon } from './icon';
import { palette, radius, shadow, spacing, type } from '../theme/tokens';

type CardProps = {
  children: ReactNode;
  elevated?: boolean;
  selected?: boolean;
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, elevated, selected, onPress, label, style }: CardProps) {
  const [focused, setFocused] = useState(false);
  const appearance = [styles.card, elevated && shadow, selected && styles.selected, style];
  if (!onPress) return <View style={appearance}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-pressed={Platform.OS === 'web' ? selected : undefined}
      accessibilityState={Platform.OS === 'web' || selected === undefined ? undefined : { selected }}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [appearance, focused && styles.focused, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

type FrameCardProps = {
  title: string;
  detail: string;
  selected?: boolean;
  onPress?: () => void;
} & ({ source: NonNullable<ImageProps['source']>; preview?: never } | { source?: never; preview: ReactNode });

export function FrameCard({ title, detail, source, preview, selected, onPress }: FrameCardProps) {
  return (
    <Card elevated selected={selected} onPress={onPress} label={`${title}, ${detail}`} style={styles.frameCard}>
      {source === undefined
        ? <View style={[styles.frameImage, styles.framePreview]}>{preview}</View>
        : <Image source={source} contentFit="cover" loading="lazy" cachePolicy="memory-disk" style={styles.frameImage} />}
      <View style={styles.cardCopy}>
        <Text style={[type.titleSmall, styles.ink]}>{title}</Text>
        <Text style={[type.labelSmall, styles.detail]}>{detail}</Text>
      </View>
    </Card>
  );
}

export type PhotoCount = 2 | 3 | 4 | 6;

export function LayoutPreview({ count, selected, testID }: { count: PhotoCount; selected?: boolean; testID?: string }) {
  return (
    <View aria-hidden testID={testID} style={[styles.layoutPreview, count === 6 && styles.gridPreview]}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[count === 6 ? styles.gridSlot : styles.slot, selected && styles.selectedSlot]} />
      ))}
    </View>
  );
}

export function LayoutCard({ count, title, selected, onPress }: {
  count: PhotoCount; title: string; selected: boolean; onPress: () => void;
}) {
  return (
    <Card selected={selected} onPress={onPress} label={title} style={styles.layoutCard}>
      <LayoutPreview count={count} selected={selected} testID="layout-preview" />
      <Text style={[type.label, styles.layoutTitle]}>{title}</Text>
      {selected && (
        <View style={styles.layoutSelected}>
          <Icon name="check_circle" color={palette.primary} size={18} />
        </View>
      )}
    </Card>
  );
}

export function PhotoCard({ source, number, issue, onLoad, onError, onRetake, onView }: {
  source: ImageProps['source']; number: number; issue?: string; onLoad?: ImageProps['onLoad'];
  onError?: ImageProps['onError']; onRetake: () => void; onView?: () => void;
}) {
  return (
    <Card style={styles.photoCard}>
      {issue ? <View style={[styles.photo, styles.photoPlaceholder]}>
        <Text style={[type.bodySmall, styles.detail]}>{issue}</Text>
      </View> : <Image source={source} accessibilityLabel={`Ảnh ${number}`} style={styles.photo} contentFit="cover"
        cachePolicy="none" enforceEarlyResizing onLoad={onLoad} onError={onError} />}
      <Button label={`Chụp lại ảnh ${number}`} variant="secondary" onPress={onRetake} />
      {onView && <Button label={`Xem ảnh ${number}`} variant="tertiary" onPress={onView} />}
    </Card>
  );
}

export function FilterCard({ label, source, selected, onPress }: {
  label: string; source: ImageProps['source']; selected: boolean; onPress: () => void;
}) {
  return (
    <Card label={label} selected={selected} onPress={onPress} style={styles.filter}>
      <Image source={source} style={styles.filterImage} contentFit="cover" />
      <Text style={[type.labelSmall, styles.ink]}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    minWidth: 0, gap: spacing.sm, padding: spacing.md, backgroundColor: palette.paper,
    borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg,
  },
  selected: { backgroundColor: palette.rose, borderColor: palette.primary },
  focused: { outlineColor: palette.forest, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
  pressed: { opacity: 0.84 },
  ink: { color: palette.ink },
  detail: { color: palette.muted },
  frameCard: { padding: 0, gap: 0 },
  frameImage: { width: '100%', aspectRatio: 1.35, borderTopLeftRadius: radius.lg - 1, borderTopRightRadius: radius.lg - 1 },
  framePreview: { alignItems: 'center', justifyContent: 'center', backgroundColor: palette.linen },
  cardCopy: { gap: spacing.xs, padding: spacing.md },
  layoutCard: { alignItems: 'center', minHeight: 148, justifyContent: 'center' },
  layoutSelected: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  layoutTitle: { color: palette.ink, textAlign: 'center' },
  layoutPreview: { width: 36, height: 64, gap: 3, padding: 4, backgroundColor: palette.cream, borderRadius: radius.sm },
  gridPreview: { width: 52, height: 64, flexDirection: 'row', flexWrap: 'wrap' },
  slot: { flex: 1, borderRadius: 2, backgroundColor: palette.borderStrong },
  gridSlot: { width: 20, height: 16, borderRadius: 2, backgroundColor: palette.borderStrong },
  selectedSlot: { backgroundColor: palette.primary },
  photoCard: { padding: spacing.sm },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.base },
  photoPlaceholder: { backgroundColor: palette.linen, alignItems: 'center', justifyContent: 'center', padding: spacing.xs },
  filter: { width: 92, padding: spacing.xs, alignItems: 'center', borderRadius: radius.base },
  filterImage: { width: '100%', aspectRatio: 1, borderRadius: radius.sm },
});
