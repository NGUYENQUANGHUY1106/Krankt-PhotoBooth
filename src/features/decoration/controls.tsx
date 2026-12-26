import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { Icon } from '../../components/icon';
import type { IconName } from '../../components/icon';
import { Percentage } from '../../adapters/percentage';
import { palette, type } from '../../theme/tokens';
import { colors } from './styles';
import type { Desk } from './desk';
export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  group: { gap: 10 },
  label: { ...type.label, color: palette.ink },
  note: { ...type.bodySmall, color: palette.muted, fontSize: 13, lineHeight: 20 },
  field: {
    ...type.bodySmall,
    minHeight: 44,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: palette.paper,
    color: palette.ink,
  },
  card: {
    backgroundColor: palette.canvas,
    borderRadius: 14,
    borderColor: palette.border,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    gap: 4,
    padding: 6,
  },
  active: { borderColor: palette.primary, backgroundColor: palette.rose },
});
export function Tag({
  name,
  run,
  on,
  icon,
  tiny,
  disabled,
  main,
}: {
  name: string;
  run: () => void;
  on?: boolean;
  icon?: IconName;
  tiny?: boolean;
  disabled?: boolean;
  main?: boolean;
}) {
  const color = main ? '#fff' : on ? palette.primary : palette.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: on, disabled }}
      disabled={disabled}
      onPress={run}
      style={({ pressed }) => [
        ui.card,
        ui.line,
        {
          borderRadius: 22,
          paddingHorizontal: tiny ? 6 : 12,
          backgroundColor: 'transparent',
          borderColor: tiny ? 'transparent' : palette.border,
        },
        on && ui.active,
        main && { backgroundColor: palette.primary, borderColor: palette.primary },
        (pressed || disabled) && { opacity: disabled ? 0.36 : 0.7 },
      ]}
    >
      {icon && <Icon name={icon} color={color} size={20} />}
      {!tiny && <Text style={[type.labelSmall, { color }]}>{name}</Text>}
    </Pressable>
  );
}
export function Note({ children }: { children: ReactNode }) {
  return <Text style={ui.note}>{children}</Text>;
}
export function Row({ children }: { children: ReactNode }) {
  return <View style={ui.row}>{children}</View>;
}
export function Choices({
  items,
  value,
  choose,
}: {
  items: readonly string[];
  value?: string;
  choose: (v: string, i: number) => void;
}) {
  return (
    <Row>
      {items.map((v, i) => (
        <Tag key={v} name={v} on={value === v} run={() => choose(v, i)} />
      ))}
    </Row>
  );
}
export function Slider({
  name,
  value,
  max = 100,
  min = 0,
  change,
  reset,
  step = 1,
}: {
  name: string;
  value: number;
  min?: number;
  max?: number;
  change: (n: number) => void;
  reset?: number;
  step?: number;
}) {
  return (
    <View>
      <View style={ui.line}>
        <Text style={[ui.label, { flex: 1 }]}>{name}</Text>
        <Text style={type.labelSmall}>{Number(value.toFixed(2))}</Text>
        {reset !== undefined && <Tag tiny icon="refresh" name={'Đặt lại ' + name} run={() => change(reset)} />}
      </View>
      <Percentage
        label={name}
        value={((value - min) / (max - min)) * 100}
        change={(v) => change(Math.round((min + (v / 100) * (max - min)) / step) * step)}
      />
    </View>
  );
}
export function Paint({
  a,
  value,
  change,
  name = 'Màu',
}: {
  a: Desk;
  value: string;
  change: (s: string) => void;
  name?: string;
}) {
  const [hex, write] = useState<string>();
  function pick(c: string) {
    a.setRecent((old) => [c, ...old.filter((v) => v !== c)].slice(0, 5));
    change(c);
  }
  return (
    <View style={ui.group}>
      <View style={ui.line}>
        <Text style={ui.label}>{name}</Text>
        <TextInput
          style={[ui.field, { flex: 1 }]}
          value={hex ?? value}
          accessibilityLabel={name + ' HEX'}
          maxLength={7}
          onBlur={() => write(undefined)}
          onChangeText={(v) => {
            write(v);
            if (/^#?[0-9a-f]{6}$/i.test(v)) pick('#' + v.replace('#', ''));
          }}
        />
        <Tag name="Lấy màu" run={() => a.setSample(a.sample ? undefined : { change: pick })} on={!!a.sample} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {[...new Set([...a.recent, ...colors])].map((c) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={name + ' ' + c}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            onPress={() => pick(c)}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: c,
                borderWidth: value === c ? 3 : 1,
                borderColor: value === c ? palette.gold : palette.border,
              }}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function Art({ uri, width = 66, height = width }: { uri: string; width?: number; height?: number }) {
  return <Image source={{ uri }} cachePolicy="none" contentFit="contain" style={{ width, height }} />;
}
export function Tile({
  name,
  run,
  on,
  children,
}: {
  name: string;
  run: () => void;
  on?: boolean;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: on }}
      onPress={run}
      style={({ pressed }) => [ui.card, { width: 91 }, (on || pressed) && ui.active]}
    >
      {children}
      <Text style={[type.labelSmall, { textAlign: 'center', color: palette.ink }]}>{name}</Text>
    </Pressable>
  );
}
