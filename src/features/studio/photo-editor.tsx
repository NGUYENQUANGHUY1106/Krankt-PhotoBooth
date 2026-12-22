import { Image } from 'expo-image';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loadStudioRenderer } from '../../adapters/studio-renderer-loader';
import { Button } from '../../components/actions';
import { Card } from '../../components/cards';
import { ErrorState, Loading } from '../../components/feedback';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { hasCompletePhotos } from '../../stores/studio-session';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { defaultPhotoEdit, editorFilters } from '../../types/studio-edit';
import type { EditorFilter } from '../../types/studio-edit';
import { layouts } from '../catalog/catalog-data';
import type { LayoutId } from '../catalog/catalog-data';
import { useStudio } from '../catalog/catalog-provider';
import { makeEditorComposition } from './editor-composition';
import { EditorFramePicker } from './editor-frame-picker';

const presets = Object.entries(editorFilters) as [EditorFilter, string][];

export default function PhotoEditor() {
  const { layout, captures, confirmedPhotos, retakeSlot } = useStudio((state) => state);
  if (!layout || retakeSlot !== undefined || captures !== confirmedPhotos ||
    !hasCompletePhotos(layout, captures)) return <Redirect href="/studio/review" />;
  return <EditorWorkspace layout={layout} />;
}

function EditorWorkspace({ layout }: { layout: LayoutId }) {
  const router = useRouter();
  const { desktop } = useLayout();
  const { frame, captures, edits, updateEdit } = useStudio((state) => state);
  const [slot, setSlot] = useState(0);
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const edit = edits[slot] ?? defaultPhotoEdit;
  const { width, height } = layouts[layout];

  useFocusEffect(useCallback(() => {
    const task = new AbortController();
    setStatus('loading');
    async function render() {
      try {
        const { renderStudioPreview } = await loadStudioRenderer();
        if (task.signal.aborted) return;
        const input = makeEditorComposition(layout, frame, captures, edits);
        const image = await renderStudioPreview(input, task.signal);
        if (!task.signal.aborted) {
          setPreview(image);
          setStatus('ready');
        }
      } catch {
        if (!task.signal.aborted) setStatus('error');
      }
    }
    void render();
    return () => task.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Retry requests the same scene again.
  }, [layout, frame, captures, edits, retry]));

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.scroll}>
      <ResponsiveContainer style={styles.stack}>
        <View style={styles.heading}>
          <Button label="Về xem lại ảnh" icon="arrow_back" variant="tertiary" onPress={() => router.dismissTo('/studio/review')} />
          <Text accessibilityRole="header" aria-level={1} style={styles.title}>Chỉnh sửa ảnh</Text>
        </View>
        <View style={[styles.workspace, desktop && styles.desktop]}>
          <Card style={styles.canvas}>
            <View style={[styles.preview, { width: 426 * width / height, aspectRatio: width / height }]}>
              {preview && status !== 'error' && <Image source={{ uri: preview }} contentFit="contain" style={StyleSheet.absoluteFill}
                accessibilityLabel="Bản xem trước ảnh ghép" cachePolicy="none" />}
            </View>
            <Text style={styles.note}>{frame?.name ?? 'Không khung'} · {width} × {height} px</Text>
            {status === 'loading' && <Loading label="Đang cập nhật bản xem trước" />}
            {status === 'error' && <ErrorState title="Chưa tạo được bản xem trước"
              detail="Kiểm tra ảnh hoặc chọn khung khác rồi thử lại." actionLabel="Thử lại" onAction={() => setRetry(retry + 1)} />}
          </Card>
          <Card style={desktop ? styles.desktopTools : undefined}>
            <Text accessibilityRole="header" style={styles.subtitle}>Chọn ảnh</Text>
            <View style={styles.actions}>
              {captures.map((photo) => <Button key={photo.slotIndex} label={`Ảnh ${photo.slotIndex + 1}`}
                variant={slot === photo.slotIndex ? 'primary' : 'secondary'} onPress={() => setSlot(photo.slotIndex)} />)}
            </View>
            <Text accessibilityRole="header" style={styles.subtitle}>Bộ lọc ảnh {slot + 1}</Text>
            <View style={styles.actions}>
              {presets.map(([filter, label]) => <Button key={filter} label={label}
                variant={filter === edit.filter ? 'primary' : 'secondary'} onPress={() => updateEdit(slot, { filter })} />)}
            </View>
            <Button label={edit.flip ? `Bỏ lật ảnh ${slot + 1}` : `Lật ngang ảnh ${slot + 1}`}
              variant="secondary" onPress={() => updateEdit(slot, { flip: !edit.flip })} />
            <Button label="Đổi khung" icon="filter_frames" variant="secondary" onPress={() => setPicking(true)} />
            <Button label="Xuất ảnh" disabled={status !== 'ready'} onPress={() => router.push('/studio/export')} />
          </Card>
        </View>
      </ResponsiveContainer>
    </ScrollView>
    {picking && <EditorFramePicker layout={layout} captures={captures} close={() => setPicking(false)} />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas },
  scroll: { paddingVertical: spacing.lg },
  stack: { gap: spacing.md },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  workspace: { gap: spacing.md },
  desktop: { flexDirection: 'row', alignItems: 'flex-start' },
  desktopTools: { width: 360 },
  canvas: { flex: 1, minWidth: 0, alignItems: 'center' },
  preview: { maxWidth: '100%', borderRadius: radius.sm, overflow: 'hidden', backgroundColor: palette.linen },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: { ...type.headlineSmall, color: palette.ink },
  subtitle: { ...type.titleSmall, color: palette.ink },
  note: { ...type.bodySmall, color: palette.muted, textAlign: 'center' },
});
