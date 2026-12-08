import type { CameraCapturedPicture } from 'expo-camera';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { AppState, Button, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { photoThumbnail } from '../../adapters/camera';
import { removeTemporaryImage } from '../../adapters/local-image';
import { saveImage } from '../../adapters/media-save';
import { renderExport, renderPreview } from '../../adapters/renderer';
import type { Format } from '../../adapters/renderer';
import { colors } from '../../theme/colors';
import { CameraPanel } from './camera-panel';
import { composition } from './layout';
import type { Layout } from './layout';
import { R2FixtureCheck } from './r2-fixture-check';

const formatMiB = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MiB`;

export default function PrototypeScreen({ onClose }: { onClose: () => void }) {
  const [photo, setPhoto] = useState<CameraCapturedPicture>();
  const [thumbnail, setThumbnail] = useState<string>();
  const [layout, setLayout] = useState<Layout>('grid');
  const [flip, setFlip] = useState(false);
  const [mono, setMono] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [previewError, setPreviewError] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const [measurement, setMeasurement] = useState('');
  const exporting = useRef(false);
  const original = photo?.uri;
  const originalWidth = photo?.width;
  const { width, height, slots } = composition(layout);
  const device = Platform.OS === 'android' ? Platform.constants.Model : undefined;

  useEffect(() => {
    const listener = AppState.addEventListener('change', setAppState);
    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (!original || !originalWidth) return;
    let active = true;
    let localThumbnail: string | undefined;
    void photoThumbnail(original, originalWidth).then((uri) => {
      if (active) {
        localThumbnail = uri;
        setThumbnail(uri);
      } else {
        removeTemporaryImage(uri);
      }
    }).catch(() => {
      // The original remains available for review and export if thumbnail creation fails.
    });
    return () => {
      active = false;
      if (localThumbnail) removeTemporaryImage(localThumbnail);
      removeTemporaryImage(original);
    };
  }, [original, originalWidth]);

  useEffect(() => {
    let active = true;
    void renderPreview({ original, layout, flip, mono }).then((uri) => {
      if (active) {
        setPreview(uri);
        setPreviewError(false);
      }
    }).catch(() => {
      if (active) {
        setPreview(undefined);
        setPreviewError(true);
      }
    });
    return () => { active = false; };
  }, [original, layout, flip, mono]);

  function changePhoto(next?: CameraCapturedPicture) {
    setThumbnail(undefined);
    setPhoto(next);
  }

  async function exportImage(format: Format) {
    if (cameraActive || exporting.current) return;
    exporting.current = true;
    setBusy(true);
    setResult('');
    setMeasurement('');
    setError('');
    try {
      const start = performance.now();
      const output = await renderExport({ original, layout, flip, mono }, format);
      const elapsed = Math.round(performance.now() - start);
      const time = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
      await saveImage(output.bytes, `krankt-photobooth-${time}.${format}`, output.mime);
      const total = Math.round(performance.now() - start);
      const heap = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory?.usedJSHeapSize;
      const action = Platform.OS === 'web' ? 'Đã khởi tạo tải xuống' : 'Đã lưu vào thư viện';
      setResult(`${action} · ${output.width} × ${output.height} · ${output.bytes.length} byte · ${elapsed} ms render`);
      setMeasurement(`${format.toUpperCase()} · ${total} ms đến khi saveImage trả về · ${typeof heap === 'number' ? `heap JS sau xuất ${formatMiB(heap)}` : 'heap JS không khả dụng'}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không xuất được ảnh. Hãy thử lại.');
    } finally {
      exporting.current = false;
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Button title="Thoát prototype" onPress={onClose} disabled={busy} />
      <Text accessibilityRole="header" style={styles.title}>Camera và xuất ảnh</Text>
      <Text style={styles.text}>Ảnh được xử lý trên thiết bị. Một ảnh chụp được dùng lại cho mọi ô.</Text>
      <Text style={styles.text} selectable>
        {device ? `${device} · ` : ''}{Platform.OS} {Platform.Version} · {appState ?? 'chưa rõ lifecycle'} · camera {cameraActive ? 'đang mở' : 'đã tắt'}
      </Text>
      <CameraPanel onCapture={changePhoto} onActiveChange={setCameraActive} disabled={busy} />
      {photo && (
        <>
          <Image accessible source={thumbnail ?? photo.uri} accessibilityLabel="Ảnh vừa chụp" style={styles.photo} contentFit="contain" cachePolicy="none" />
          <Text style={styles.text}>Ảnh nguồn {photo.width} × {photo.height} px</Text>
          <Button title="Dùng lại ảnh mẫu" disabled={busy} onPress={() => changePhoto()} />
          {(photo.width < slots[0].width || photo.height < slots[0].height) &&
            <Text style={styles.text}>Ảnh nguồn nhỏ hơn ô ghép. Chi tiết có thể giảm khi phóng ảnh.</Text>}
        </>
      )}
      <View style={styles.controls}>
        <Button title={layout === 'grid' ? 'Thử dải 4 ô' : 'Thử lưới 6 ô'} disabled={busy} onPress={() => setLayout(layout === 'grid' ? 'strip' : 'grid')} />
        <Button title={mono ? 'Dùng màu gốc' : 'Áp dụng lọc đen trắng'} disabled={busy} onPress={() => setMono(!mono)} />
        <Button title={flip ? 'Bỏ lật ngang' : 'Lật ngang ảnh'} disabled={busy} onPress={() => setFlip(!flip)} />
      </View>
      <Text style={styles.text}>{width} × {height} px</Text>
      {previewError && <Text accessibilityRole="alert" style={styles.error}>Không tạo được bản xem trước.</Text>}
      {preview && (
        <Image accessible source={preview} accessibilityLabel="Xem trước bố cục" contentFit="contain" cachePolicy="none"
          style={[styles.composition, { aspectRatio: width / height }]} />
      )}
      <View style={styles.controls}>
        <Button title="Xuất PNG" onPress={() => void exportImage('png')} disabled={busy || cameraActive} />
        <Button title="Xuất JPG" onPress={() => void exportImage('jpg')} disabled={busy || cameraActive} />
      </View>
      {busy && <Text style={styles.text}>Đang xuất ảnh…</Text>}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {result ? <Text accessibilityLiveRegion="polite" style={styles.text}>{result}</Text> : null}
      {measurement ? <Text style={styles.text} selectable>{measurement}</Text> : null}
      {__DEV__ && <R2FixtureCheck />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 16, padding: 24 },
  title: { color: colors.text, fontWeight: '700', fontSize: 26 },
  text: { color: colors.text, fontSize: 16 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { width: '100%', height: 200 },
  composition: { width: 240, maxWidth: '100%', alignSelf: 'center', borderColor: colors.border, borderWidth: 1 },
  error: { color: colors.error },
});
