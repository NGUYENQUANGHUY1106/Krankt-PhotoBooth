import { Image } from 'expo-image';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { prepareLocalImage } from '../../adapters/media-save';
import type { Format } from '../../adapters/render-skia';
import { loadStudioRenderer } from '../../adapters/studio-renderer-loader';
import { Button } from '../../components/actions';
import { Card } from '../../components/cards';
import { Loading, Modal } from '../../components/feedback';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { hasCompletePhotos } from '../../stores/studio-session';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { PhotoPermissionError } from '../../types/local-image-save';
import type { LocalSaveResult, PreparedLocalImage } from '../../types/local-image-save';
import { layouts } from '../catalog/catalog-data';
import type { LayoutId } from '../catalog/catalog-data';
import { useStudio } from '../catalog/catalog-provider';
import { makeEditorComposition } from './editor-composition';
import { exportFilename, lowResolutionSlots } from './export-options';

type Output = {
  name: string;
  dimensions: string;
  size: number;
  renderMs: number;
  file: PreparedLocalImage;
};

const formats = ['png', 'jpg'] as const;
const outcomes: Record<LocalSaveResult, string> = {
  saved: 'Đã lưu ảnh vào thư viện.',
  'download-requested': 'Đã gửi yêu cầu tải. Kiểm tra mục Tệp đã tải xuống của trình duyệt.',
  'view-only': 'Trình duyệt không hỗ trợ tải trực tiếp. Mở ảnh để lưu bằng trình duyệt.',
};

export default function PhotoExport() {
  const { layout, captures, confirmedPhotos, retakeSlot } = useStudio((state) => state);
  if (!layout || retakeSlot !== undefined || captures !== confirmedPhotos ||
      !hasCompletePhotos(layout, captures)) return <Redirect href="/studio/review" />;
  return <ExportWorkspace layout={layout} />;
}

function ExportWorkspace({ layout }: { layout: LayoutId }) {
  const router = useRouter();
  const { desktop } = useLayout();
  const { frame, captures, edits, restart } = useStudio((state) => state);
  const [format, setFormat] = useState<Format>('png');
  const [scale, setScale] = useState<1 | 0.5>(1);
  const [preview, setPreview] = useState<string>();
  const [previewPending, setPreviewPending] = useState(true);
  const [output, setOutput] = useState<Output>();
  const [busy, setBusy] = useState<'rendering' | 'saving'>();
  const [result, setResult] = useState<LocalSaveResult>();
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);
  const [reset, setReset] = useState(false);
  const prepared = useRef<Output | undefined>(undefined);
  const operation = useRef<AbortController | null>(null);
  const { width, height } = layouts[layout];
  const scene = useMemo(() => {
    try { return makeEditorComposition(layout, frame, captures, edits); }
    catch { return null; }
  }, [layout, frame, captures, edits]);
  const lowResolution = scene ? lowResolutionSlots(scene.photos, captures, scale) : [];
  const web = Platform.OS === 'web';

  const clearOutput = useCallback(() => {
    prepared.current?.file.dispose();
    prepared.current = undefined;
    setOutput(undefined);
    setResult(undefined);
    setError('');
    setDenied(false);
  }, []);

  useFocusEffect(useCallback(() => {
    const task = new AbortController();
    setBusy(undefined);
    setPreview(undefined);
    setPreviewPending(Boolean(scene));
    async function showPreview() {
      if (!scene) return;
      try {
        const { renderStudioPreview } = await loadStudioRenderer();
        if (task.signal.aborted) return;
        const uri = await renderStudioPreview(scene, task.signal);
        if (!task.signal.aborted) setPreview(uri);
      } catch {
        if (!task.signal.aborted) setError('Chưa tạo được bản xem trước. Bạn có thể thử tạo tệp hoặc quay lại Editor.');
      } finally {
        if (!task.signal.aborted) setPreviewPending(false);
      }
    }
    void showPreview();
    return () => {
      task.abort();
      operation.current?.abort();
      operation.current = null;
      clearOutput();
    };
  }, [scene, clearOutput]));

  async function createFile() {
    if (operation.current || !scene) return;
    const task = new AbortController();
    operation.current = task;
    clearOutput();
    setBusy('rendering');
    try {
      const { renderStudioExport } = await loadStudioRenderer();
      if (task.signal.aborted) return;
      const started = performance.now();
      const image = await renderStudioExport(scene, format, task.signal, scale);
      if (task.signal.aborted) return;
      const name = exportFilename(format);
      const file = {
        name, dimensions: `${image.width} × ${image.height} px`, size: image.bytes.byteLength,
        renderMs: Math.round(performance.now() - started),
        file: prepareLocalImage(image.bytes, name, image.mime),
      };
      prepared.current = file;
      setOutput(file);
    } catch {
      if (!task.signal.aborted) {
        setError(scale === 1
          ? 'Chưa tạo được tệp. Hãy thử lại hoặc chọn kích thước nhỏ hơn.'
          : 'Chưa tạo được tệp. Hãy thử lại hoặc kiểm tra ảnh trong Editor.');
      }
    } finally {
      if (operation.current === task) {
        operation.current = null;
        setBusy(undefined);
      }
    }
  }

  async function save() {
    if (operation.current || !prepared.current || result === 'saved') return;
    const task = new AbortController();
    operation.current = task;
    setError('');
    setDenied(false);
    setResult(undefined);
    setBusy('saving');
    try {
      const outcome = await prepared.current.file.save(task.signal);
      if (!task.signal.aborted) setResult(outcome);
    } catch (failure) {
      if (!task.signal.aborted) {
        const permissionDenied = failure instanceof PhotoPermissionError;
        setDenied(permissionDenied);
        setError(permissionDenied ? failure.message : 'Chưa lưu được tệp. Kiểm tra bộ nhớ hoặc thử lại.');
      }
    } finally {
      if (operation.current === task) {
        operation.current = null;
        setBusy(undefined);
      }
    }
  }

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.scroll}>
      <ResponsiveContainer style={styles.stack}>
        <View style={styles.heading}>
          <Button label="Về chỉnh sửa ảnh" icon="arrow_back" variant="tertiary"
            onPress={() => router.dismissTo('/studio/editor')} />
          <Text accessibilityRole="header" aria-level={1} style={styles.title}>Xuất ảnh</Text>
        </View>
        <View style={[styles.workspace, desktop && styles.desktop]}>
          <Card style={styles.canvas}>
            <View style={[styles.preview, { width: 426 * width / height, aspectRatio: width / height }]}>
              {preview && <Image source={{ uri: preview }} contentFit="contain" style={StyleSheet.absoluteFill}
                accessibilityLabel="Xem trước ảnh xuất" cachePolicy="none" />}
            </View>
            {previewPending && <Loading label="Đang tạo bản xem trước" />}
            <Text style={styles.detail}>{frame?.name ?? 'Không khung'}</Text>
          </Card>
          <Card style={desktop ? styles.desktopTools : undefined}>
            <Text accessibilityRole="header" style={styles.subtitle}>Định dạng</Text>
            <View style={styles.actions}>{formats.map((value) => <Button key={value} label={value.toUpperCase()}
              variant={format === value ? 'primary' : 'secondary'} disabled={Boolean(busy)} onPress={() => {
                if (!operation.current && format !== value) { clearOutput(); setFormat(value); }
              }} />)}</View>
            <Text accessibilityRole="header" style={styles.subtitle}>Kích thước</Text>
            <View style={styles.actions}>{([1, 0.5] as const).map((value) => <Button key={value}
              label={`${width * value} × ${height * value} px`} variant={scale === value ? 'primary' : 'secondary'}
              disabled={Boolean(busy)} onPress={() => {
                if (!operation.current && scale !== value) { clearOutput(); setScale(value); }
              }} />)}</View>
            {lowResolution.length > 0 && <Text style={styles.detail}>
              Ảnh {lowResolution.join(', ')} có độ phân giải thấp hơn ô ảnh ở kích thước đã chọn.
            </Text>}
            {!scene && <Text accessibilityRole="alert" style={styles.error}>Không đọc được phiên ảnh. Hãy quay lại kiểm tra ảnh và khung.</Text>}
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            {denied && <Button label="Mở Cài đặt" variant="secondary" onPress={() => {
              void Linking.openSettings().catch(() => setError('Hãy mở Cài đặt và cấp quyền thêm ảnh.'));
            }} />}
            {!output && <Button label={`Tạo tệp ${format.toUpperCase()}`} loading={busy === 'rendering'}
              disabled={!scene || previewPending} onPress={() => void createFile()} />}
            {output && <>
              <Text style={styles.name}>{output.name}</Text>
              <Text style={styles.detail}>{output.dimensions} · {(output.size / 1024).toFixed(1)} KB · {output.renderMs} ms</Text>
              <Button label={web ? 'Tải ảnh xuống' : 'Lưu vào Ảnh'} loading={busy === 'saving'}
                disabled={result === 'saved' || result === 'view-only'} onPress={() => void save()} />
              {output.file.open && <Button label="Mở ảnh để lưu" variant="secondary" onPress={output.file.open} />}
            </>}
            {result && <Text accessibilityLiveRegion="polite" style={styles.detail}>{outcomes[result]}</Text>}
            <Button label="Bắt đầu phiên mới" variant="tertiary" disabled={Boolean(busy)} onPress={() => setReset(true)} />
          </Card>
        </View>
      </ResponsiveContainer>
    </ScrollView>
    {reset && <Modal visible title="Bắt đầu phiên mới?" onClose={() => setReset(false)}>
      <Text style={styles.detail}>Ảnh tạm và chỉnh sửa của phiên hiện tại sẽ được xóa.</Text>
      <Button label="Bắt đầu phiên mới" onPress={() => {
        setReset(false);
        restart();
        router.dismissTo('/studio/layout');
      }} />
      <Button label="Giữ phiên hiện tại" variant="secondary" onPress={() => setReset(false)} />
    </Modal>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas },
  scroll: { paddingVertical: spacing.lg },
  stack: { gap: spacing.md },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  workspace: { gap: spacing.md },
  desktop: { flexDirection: 'row', alignItems: 'flex-start' },
  desktopTools: { width: 370 },
  canvas: { flex: 1, minWidth: 0, alignItems: 'center' },
  preview: { maxWidth: '100%', borderRadius: radius.sm, overflow: 'hidden', backgroundColor: palette.linen },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: { ...type.headlineSmall, color: palette.ink },
  subtitle: { ...type.titleSmall, color: palette.ink },
  name: { ...type.labelSmall, color: palette.ink },
  detail: { ...type.bodySmall, color: palette.muted },
  error: { ...type.bodySmall, color: palette.error },
});
