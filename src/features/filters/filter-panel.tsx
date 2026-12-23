import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Percentage } from '../../adapters/percentage';
import { Button } from '../../components/actions';
import { Input } from '../../components/fields';
import { palette, radius, spacing, type } from '../../theme/tokens';
import type { ColorEdit, EditorFilter } from '../../types/studio-edit';
import { byId, findFilters, groups } from './catalog';
import { loadPreferences, mark, usePreferences } from './preferences';
import { useThumbnails } from './previews';

type PanelProps = {
  source?: string;
  value: ColorEdit;
  change: (edit: ColorEdit) => void;
  compare: (held: boolean) => void;
  applyAll?: (edit: ColorEdit) => void;
  onApply?: () => void;
  comparing?: boolean;
  sampleOnly?: boolean;
};

function Tile({ id, selected, favorite, pick, get, loading }: {
  id: EditorFilter; selected: boolean; favorite: boolean; pick: () => void;
  get?: (id: EditorFilter) => string; loading: boolean;
}) {
  const name = byId.get(id)!.name;
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [result, setResult] = useState<{ get: typeof get; id: EditorFilter; uri: string }>();
  const thumbnail = result?.get === get && result?.id === id ? result.uri : undefined;
  useEffect(() => {
    if (!get) return;
    const job = requestAnimationFrame(() => {
      try { setResult({ get, id, uri: get(id) }); }
      catch { setResult({ get, id, uri: '' }); }
    });
    return () => cancelAnimationFrame(job);
  }, [get, id]);
  return <View style={styles.tile}>
    <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected }}
      aria-pressed={selected} onPress={pick} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [styles.tileButton, (pressed || hovered) && styles.hover,
        selected && styles.active, focused && styles.focus]}>
      <View style={styles.image}>
        {thumbnail ? <Image source={{ uri: thumbnail }} accessible={false} style={StyleSheet.absoluteFill}
          cachePolicy="none" contentFit="cover" /> : thumbnail === '' ? <Text style={styles.label}>Lỗi ảnh</Text>
          : loading ? <ActivityIndicator color={palette.primary} /> : <Text style={styles.label}>{name.slice(0, 1)}</Text>}
      </View>
      <Text numberOfLines={2} style={[styles.label, styles.name, selected && styles.accent]}>{name}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={(favorite ? 'Bỏ yêu thích ' : 'Yêu thích ') + name}
      aria-pressed={favorite} hitSlop={3} onPress={() => mark(id, true)} style={styles.heart}>
      <Text style={styles.heartText}>{favorite ? '♥' : '♡'}</Text>
    </Pressable>
  </View>;
}

export function FilterPanel({ source, value, change, compare, applyAll, onApply, comparing, sampleOnly }: PanelProps) {
  const [group, setGroup] = useState(groups[0]);
  const [query, setQuery] = useState('');
  const { favorites, recent, transient } = usePreferences();
  const { get, failed } = useThumbnails(source);
  useEffect(() => { void loadPreferences(); }, []);
  const items = useMemo(() => findFilters(group, query, favorites, recent), [group, query, favorites, recent]);
  const percent = value.filter === 'original' ? 0 : Math.round((value.amount ?? 1) * 100);
  const original = { filter: 'original' } as const;
  function pick(filter: EditorFilter) {
    change({ filter, amount: filter === 'original' ? 0 : 0.8 });
    mark(filter);
  }
  return <View style={styles.panel}>
    <Input label="Tìm bộ lọc" variant="search" placeholder="Tên, nhóm màu hoặc từ khóa" autoCorrect={false}
      value={query} onChangeText={setQuery} />
    <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={styles.row}>
      {groups.map((name) => <Button key={name} label={name} variant={group === name ? 'primary' : 'secondary'}
        onPress={() => { setGroup(name); setQuery(''); }} />)}
    </ScrollView>
    {failed && <Text accessibilityRole="alert" style={styles.label}>Chưa tải được ảnh mẫu. Bạn vẫn có thể chọn màu.</Text>}
    {!source && <Text style={styles.label}>Ảnh mẫu sẽ hiện khi có hình từ camera hoặc ảnh chụp.</Text>}
    {items.length ? <FlatList key={group + ':' + query} horizontal data={items} style={styles.strip}
      initialNumToRender={6} maxToRenderPerBatch={5} windowSize={3} keyboardShouldPersistTaps="handled"
      keyExtractor={(item) => item.id} getItemLayout={(_, index) => ({ length: 104, offset: index * 104, index })}
      renderItem={({ item }) => <Tile id={item.id} selected={value.filter === item.id}
        favorite={favorites.includes(item.id)} get={get} loading={Boolean(source && !failed)}
        pick={() => pick(item.id)} />} /> :
      <Text accessibilityLiveRegion="polite" style={styles.label}>{query ? 'Không tìm thấy bộ lọc.' :
        group === 'Yêu thích' ? 'Nhấn ♡ để thêm bộ lọc yêu thích.' : 'Chưa sử dụng bộ lọc nào.'}</Text>}
    {transient && <Text style={styles.label}>Trình lưu trữ không khả dụng. Tùy chọn chỉ giữ trong phiên.</Text>}
    <View style={styles.between}>
      <Text style={[type.label, styles.accent]}>{byId.get(value.filter)?.name ?? 'Original'}</Text>
      <Text style={styles.label}>{percent}%</Text>
    </View>
    {sampleOnly && get && <Sample get={get} value={comparing ? original : value} />}
    {value.filter !== 'original' && <Percentage label="Cường độ bộ lọc" value={percent}
      change={(n) => change({ filter: value.filter, amount: n / 100 })} />}
    <View style={styles.buttons}>
      <Pressable accessibilityRole="button" accessibilityLabel="Giữ xem ảnh gốc"
        onPressIn={() => compare(true)} onPressOut={() => compare(false)} onBlur={() => compare(false)}
        style={({ pressed }) => [styles.hold, pressed && styles.active]}>
        <Text style={styles.label}>Giữ xem ảnh gốc</Text>
      </Pressable>
      <Button label="Xóa bộ lọc" variant="tertiary" onPress={() => change(original)} />
      {value.filter !== 'original' && <Button label="Mặc định 80%" variant="secondary" onPress={() => pick(value.filter)} />}
      {applyAll ? <Button label="Áp dụng cho tất cả" onPress={() => { applyAll(value); mark(value.filter); }} /> :
        <Button label="Áp dụng" onPress={() => {
          mark(value.filter); onApply?.();
        }} />}
    </View>
  </View>;
}

function Sample({ get, value }: { get: (id: EditorFilter, amount?: number) => string; value: ColorEdit }) {
  const uri = useMemo(() => {
    try { return get(value.filter, value.amount); } catch { return undefined; }
  }, [get, value.filter, value.amount]);
  return uri ? <Image source={{ uri }} cachePolicy="none" accessibilityLabel="Xem màu trên ảnh mẫu"
    style={{ width: 112, height: 112, alignSelf: 'center', borderRadius: radius.base }} /> : null;
}

const styles = StyleSheet.create({
  panel: { minWidth: 0, gap: spacing.sm },
  row: { gap: spacing.sm, paddingVertical: 4, paddingHorizontal: 3 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strip: { height: 156, flexGrow: 0 },
  tile: { width: 104, padding: 4 },
  tileButton: { padding: 4, gap: 4, borderWidth: 1, borderColor: palette.border, borderRadius: radius.base },
  active: { backgroundColor: palette.rose, borderColor: palette.primary },
  focus: { outlineColor: palette.forest, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
  hover: { backgroundColor: palette.cream },
  image: { backgroundColor: palette.linen, borderRadius: radius.sm, height: 84, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center' },
  label: { ...type.labelSmall, color: palette.ink },
  name: { textAlign: 'center', height: 34 },
  accent: { color: palette.primary },
  heart: { position: 'absolute', right: 12, top: 12, alignItems: 'center', justifyContent: 'center',
    width: 32, height: 32, backgroundColor: palette.paper, borderRadius: radius.pill },
  heartText: { fontSize: 20, color: palette.primary },
  hold: { paddingHorizontal: 12, minHeight: 44, justifyContent: 'center', borderRadius: radius.pill,
    borderWidth: 1, borderColor: palette.borderStrong },
});
