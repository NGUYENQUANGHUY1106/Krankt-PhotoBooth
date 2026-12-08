import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Modal as NativeModal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { Button, IconButton } from './actions';
import { Card } from './cards';
import { Icon } from './icon';
import type { IconName } from './icon';
import { motion, palette, radius, spacing, type } from '../theme/tokens';
import { useReducedMotion } from '../theme/use-reduced-motion';

type MessageProps = { title: string; detail?: string; actionLabel?: string; onAction?: () => void };

function Message({ title, detail, actionLabel, onAction, icon, alert }: MessageProps & { icon: IconName; alert?: boolean }) {
  return (
    <Card style={styles.message}>
      <View style={[styles.messageIcon, alert && styles.errorIcon]}>
        <Icon name={icon} color={alert ? palette.primary : palette.forest} />
      </View>
      <Text accessibilityRole={alert ? 'alert' : 'header'} style={[type.subheading, styles.title]}>{title}</Text>
      {detail && <Text style={[type.bodySmall, styles.detail]}>{detail}</Text>}
      {actionLabel && onAction && <Button label={actionLabel} onPress={onAction} variant="secondary" />}
    </Card>
  );
}

export function EmptyState(props: MessageProps) {
  return <Message {...props} icon="photo_library" />;
}

export function ErrorState(props: MessageProps & { icon?: IconName }) {
  return <Message {...props} icon={props.icon ?? 'error_outline'} alert />;
}

export function Loading({ label }: { label: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{ busy: true }} style={styles.loading}>
      <ActivityIndicator color={palette.primary} />
      <Text style={[type.label, styles.detail]}>{label}</Text>
    </View>
  );
}

export function Skeleton({ height, width = '100%' }: { height: number; width?: ViewStyle['width'] }) {
  return <View aria-hidden style={[styles.skeleton, { height, width }]} />;
}

export function Modal({ visible, title, onClose, children }: {
  visible: boolean; title: string; onClose: () => void; children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));

  return (
    <NativeModal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      onShow={() => {
        if (reduced) return;
        opacity.setValue(0);
        Animated.timing(opacity, {
          toValue: 1, duration: motion.surfaceEnter, easing: Easing.out(Easing.cubic),
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      }}
    >
      <View style={styles.overlay}>
        <Pressable accessible={false} focusable={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <Animated.View accessibilityViewIsModal style={[styles.dialog, { opacity: reduced ? 1 : opacity }]}>
          <Card elevated style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text accessibilityRole="header" style={[type.subheading, styles.dialogTitle]}>{title}</Text>
              <IconButton icon="close" label="Đóng hộp thoại" onPress={onClose} />
            </View>
            {children}
          </Card>
        </Animated.View>
      </View>
    </NativeModal>
  );
}

export function Toast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  function dismiss() {
    if (reduced) { onDismiss(); return; }
    setShown(false);
    Animated.timing(opacity, {
      toValue: 0, duration: motion.surfaceExit, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => { if (finished) onDismiss(); });
  }

  return (
    <Animated.View style={[styles.toast, { opacity }]}>
      <Icon name="check_circle" color={palette.onPrimary} />
      <Text role="status" accessibilityLiveRegion="polite" style={[type.bodySmall, styles.toastText]}>{message}</Text>
      <IconButton label="Đóng thông báo" icon="close" disabled={!shown} onPress={dismiss} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  message: { alignItems: 'center', padding: spacing.lg },
  messageIcon: { padding: spacing.sm, backgroundColor: palette.linen, borderRadius: radius.pill },
  errorIcon: { backgroundColor: palette.rose },
  title: { color: palette.ink, textAlign: 'center' },
  detail: { color: palette.muted, textAlign: 'center' },
  loading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md },
  skeleton: { backgroundColor: palette.linen, borderRadius: radius.base },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.scrim, padding: spacing.md },
  dialog: { width: '100%', maxWidth: 460 },
  dialogCard: { padding: spacing.lg, gap: spacing.md },
  dialogHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  dialogTitle: { color: palette.ink, flexShrink: 1 },
  toast: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.sm, paddingLeft: spacing.md,
    borderRadius: radius.md, backgroundColor: palette.forest, gap: spacing.sm,
  },
  toastText: { flex: 1, color: palette.onPrimary },
});
