import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { IconButton } from './actions';
import { Icon } from './icon';
import { palette, radius, spacing, touchTarget, type } from '../theme/tokens';

type FieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  variant?: 'default' | 'search';
  trailing?: React.ReactNode;
};

export function Input({
  label, error, hint, variant = 'default', trailing, onFocus, onBlur, editable = true,
  accessibilityLabel, accessibilityHint, ...props
}: FieldProps) {
  const [focused, setFocused] = useState(false);
  const help = error ?? hint;

  return (
    <View style={styles.field}>
      <Text style={[type.label, styles.label]}>{label}</Text>
      <View style={[styles.fieldSurface, variant === 'search' && styles.search, !editable && styles.disabled,
        focused && styles.focused, error && styles.invalid]}>
        {variant === 'search' && <Icon name="search" size={20} color={palette.muted} />}
        <TextInput
          {...props}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={help ?? accessibilityHint}
          accessibilityState={{ disabled: !editable }}
          aria-invalid={Boolean(error)}
          editable={editable}
          placeholderTextColor={palette.muted}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[type.body, styles.input]}
        />
        {trailing}
      </View>
      {help ? (
        <Text accessibilityLiveRegion="polite" style={[type.labelSmall, error ? styles.error : styles.hint]}>{help}</Text>
      ) : null}
    </View>
  );
}

export function PasswordInput(props: Omit<FieldProps, 'secureTextEntry' | 'trailing' | 'variant'>) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={!visible}
      trailing={
        <IconButton
          icon={visible ? 'visibility_off' : 'visibility'}
          label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          disabled={props.editable === false}
          onPress={() => setVisible(!visible)}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm, minWidth: 0 },
  label: { color: palette.ink },
  fieldSurface: {
    minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, borderRadius: radius.base, borderWidth: 1,
    backgroundColor: palette.paper, borderColor: palette.muted,
  },
  search: { borderRadius: radius.pill },
  input: { flex: 1, minWidth: 0, minHeight: touchTarget, color: palette.ink, outlineWidth: 0 },
  focused: { borderColor: palette.forest, outlineColor: palette.forest, outlineWidth: 2, outlineStyle: 'solid' },
  invalid: { borderColor: palette.error },
  disabled: { opacity: 0.55 },
  hint: { color: palette.muted },
  error: { color: palette.error },
});
