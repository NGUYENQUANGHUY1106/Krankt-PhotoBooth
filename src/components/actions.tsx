import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { Icon } from './icon';
import type { IconName } from './icon';
import { palette, radius, spacing, touchTarget, type } from '../theme/tokens';

type ActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

type ButtonProps = ActionProps & {
  variant?: 'primary' | 'secondary' | 'tertiary';
  icon?: IconName;
  loading?: boolean;
};

const variants = {
  primary: { backgroundColor: palette.primary, borderColor: palette.primary, color: palette.onPrimary },
  secondary: { backgroundColor: palette.paper, borderColor: palette.border, color: palette.ink },
  tertiary: { backgroundColor: 'transparent', borderColor: 'transparent', color: palette.primary },
};

export function Button({ label, onPress, variant = 'primary', icon, disabled, loading }: ButtonProps) {
  const [focused, setFocused] = useState(false);
  const { color, ...appearance } = variants[variant];
  const inactive = Boolean(disabled || loading);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: Boolean(loading) }}
      accessibilityLabel={label}
      disabled={inactive}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.action, styles.button, appearance, focused && styles.focus,
        pressed && styles.pressed, disabled && styles.disabled,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={color} /> : icon && <Icon name={icon} color={color} size={18} />}
      <Text style={[type.label, styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ label, onPress, icon, disabled }: ActionProps & { icon: IconName }) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action, styles.icon, variants.secondary, focused && styles.focus,
        pressed && styles.pressed, disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    minHeight: touchTarget, minWidth: touchTarget, borderRadius: radius.pill,
    borderWidth: 1, justifyContent: 'center', alignItems: 'center',
  },
  button: { flexDirection: 'row', maxWidth: '100%', flexShrink: 1, gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  icon: { width: touchTarget },
  label: { minWidth: 0, flexShrink: 1, textAlign: 'center' },
  focus: { borderColor: palette.forest, outlineColor: palette.forest, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
  pressed: { opacity: 0.84 },
  disabled: { opacity: 0.48 },
});
