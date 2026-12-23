import { Image } from 'expo-image';
import { Redirect, useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { prepareCamera } from '../../adapters/camera';
import { removeTemporaryImage } from '../../adapters/local-image';
import { StudioCameraPreview } from '../../adapters/studio-camera-preview';
import type { StudioCameraHandle } from '../../adapters/studio-camera-preview';
import { Button } from '../../components/actions';
import { Card } from '../../components/cards';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { hasCompletePhotos } from '../../stores/studio-session';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { layouts } from '../catalog/catalog-data';
import { useStudio } from '../catalog/catalog-provider';
import { FilterPanel } from '../filters/filter-panel';
import { byId } from '../filters/catalog';
import { loadStudioRenderer } from '../../adapters/studio-renderer-loader';
import { useDisplayPhotos } from '../filters/display-photos';
import { defaultPhotoEdit } from '../../types/studio-edit';
import { StudioCompositionPreview } from './studio-composition-preview';

const timers = [3, 5, 10] as const;
const clock = () => performance.now();

function PortraitGrid() {
  return <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={[styles.gridLine, styles.vertical, { left: '33.33%' }]} />
    <View style={[styles.gridLine, styles.vertical, { left: '66.67%' }]} />
    <View style={[styles.gridLine, styles.horizontal, { top: '33.33%' }]} />
    <View style={[styles.gridLine, styles.horizontal, { top: '66.67%' }]} />
  </View>;
}

export function CameraStudio() {
  const router = useRouter();
  const focused = useIsFocused();
  const { retake } = useLocalSearchParams<{ retake?: string }>();
  const retaking = retake === '1';
  const { desktop } = useLayout();
  const session = useStudio((state) => state);
  const { cameraId, cameraPending, captures, deadline, facing, frame, layout, message, phase, seconds,
    cameraFailed, cameraReady, cancelRetake, captureDue, retakeSlot, suspend } = session;
  const view = useRef<StudioCameraHandle>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [sample, setSample] = useState('');
  const [compare, setCompare] = useState(false);
  const [filterError, setFilterError] = useState(false);
  const [sampling, setSampling] = useState(false);
  const [sampleError, setSampleError] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const photos = useDisplayPhotos(captures, session.edits);
  const { setCaptureColor, captureColor } = session;
  const onFilterError = useCallback(() => {
    setCaptureColor(defaultPhotoEdit);
    setFilterError(true);
  }, [setCaptureColor]);
  const running = phase === 'countdown' || phase === 'capturing';
  const mounted = phase === 'starting' || phase === 'ready' || running;
  const complete = !retaking && layout !== undefined && hasCompletePhotos(layout, captures);
  const onCameraReady = useCallback(() => {
    if (Platform.OS !== 'web') setSample('');
    cameraReady(cameraId);
  }, [cameraId, cameraReady]);
  const onCameraError = useCallback(() => cameraFailed(cameraId, Platform.OS !== 'web'), [cameraId, cameraFailed]);


  useFocusEffect(useCallback(() => {
    const background = AppState.addEventListener('change', (state) => {
      if (state === 'background' || (Platform.OS === 'web' && state !== 'active')) suspend();
    });
    const onVisibility = () => { if (document.hidden) suspend(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', onVisibility);
    return () => {
      setSample('');
      setCompare(false);
      background.remove();
      if (Platform.OS === 'web') document.removeEventListener('visibilitychange', onVisibility);
      if (retaking) cancelRetake();
      else suspend();
    };
  }, [cancelRetake, retaking, suspend]));

  useFocusEffect(useCallback(() => {
    if (layout && retaking && retakeSlot === undefined) router.dismissTo('/studio/review');
  }, [layout, retakeSlot, retaking, router]));

  useEffect(() => {
    if (!focused || phase !== 'starting') return;
    const timeout = setTimeout(() => cameraFailed(cameraId), 12_000);
    return () => clearTimeout(timeout);
  }, [cameraFailed, cameraId, focused, phase]);

  useEffect(() => {
    if (!focused || !complete || !frame) return;
    // Keep the last capture visible in the frame before handing off to Review.
    const timeout = setTimeout(() => router.replace('/studio/review'), 1000);
    return () => clearTimeout(timeout);
  }, [complete, focused, frame, router]);

  useEffect(() => {
    if (!focused || deadline === null) return;
    const update = () => {
      setRemaining(Math.max(1, Math.ceil((deadline - clock()) / 1000)));
      void captureDue(clock, async () => {
        const photo = await view.current?.take();
        if (!photo || !retaking) return photo;
        try {
          const decoded = await Image.loadAsync({ uri: photo.uri }, { maxWidth: 320, maxHeight: 320 });
          decoded.release();
          return photo;
        } catch (error) {
          removeTemporaryImage(photo.uri);
          throw error;
        }
      });
    };
    const timer = setInterval(update, 80);
    update();
    return () => clearInterval(timer);
  }, [captureDue, deadline, focused, retaking]);

  if (!focused) return null;
  if (!layout || (frame && layout !== frame.layout)) return <Redirect href="/studio/layout" />;
  const { count, label } = layouts[layout];
  if (complete && !frame) return <Redirect href="/studio/review" />;
  if (retaking && retakeSlot === undefined) return null;

  async function takeSample() {
    const camera = view.current;
    if (!camera || sampling || phase !== 'ready') return;
    setSampling(true);
    setSampleError(false);
    let uri: string | undefined;
    try {
      uri = (await camera.take())?.uri;
      if (!uri) throw Error('sample');
      const renderer = await loadStudioRenderer();
      const tile = await renderer.prepareTile(uri, 180, true);
      if (view.current === camera) setSample(renderer.tilePreview(tile, defaultPhotoEdit));
    } catch {
      if (view.current === camera) setSampleError(true);
    } finally {
      if (uri) removeTemporaryImage(uri);
      setSampling(false);
    }
  }

  const setup = !mounted && phase !== 'review';
  return <SafeAreaView style={styles.screen}>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <ResponsiveContainer style={styles.stack}>
        <View style={styles.top}>
          <Button label={retaking ? 'Hủy chụp lại' : 'Quay lại'} icon="arrow_back" variant="tertiary" onPress={() => {
            if (retaking) cancelRetake();
            else {
              suspend();
              router.replace('/studio/ready');
            }
          }} />
          <Text accessibilityRole="header" style={[type.headlineSmall, styles.ink]}>
            {retakeSlot === undefined ? 'Camera Studio' : `Chụp lại ảnh ${retakeSlot + 1}`}
          </Text>
          {!complete && <Button label={`Bộ lọc · ${byId.get(captureColor.filter)?.name ?? 'Original'}`}
            variant="secondary" icon="auto_fix_high" onPress={() => {
              setShowColors((v) => !v);
              scroll.current?.scrollTo({ y: 0 });
            }} />}
        </View>
        <View style={[styles.columns, desktop && styles.desktop]}>
          <View style={[styles.main, !desktop && styles.mobileMain]}>
            <View testID="studio-camera-viewfinder" style={styles.preview}>
              {mounted ? <StudioCameraPreview key={cameraId} cameraRef={view} facing={facing}
                color={compare ? defaultPhotoEdit : captureColor} onSample={setSample} onFilterError={onFilterError}
                onReady={onCameraReady} onError={onCameraError} /> :
                <Text style={styles.previewLabel}>Camera đang tắt</Text>}
              {mounted && showGrid && <PortraitGrid />}
              {phase === 'countdown' && <View pointerEvents="none" style={styles.countdown}>
                <Text accessibilityRole="timer" style={styles.countdownText}>{remaining || seconds}</Text>
              </View>}
              {phase === 'capturing' && <View pointerEvents="none" style={styles.countdown}>
                <Text style={styles.previewLabel}>Đang chụp…</Text>
              </View>}
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.progress}>{retaking
              ? 'Ảnh hiện tại được giữ đến khi chụp lại thành công.'
              : `Đã chụp${complete ? ' đủ' : ''} ${captures.length}/${count} ảnh`}</Text>
            {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
            {filterError && <Text accessibilityRole="alert" style={styles.error}>Không thể xem màu trực tiếp. Đã trở về Original.</Text>}
          </View>
          <View style={desktop ? styles.desktopControls : styles.stack}>
            {setup ? <Button label={phase === 'error' ? 'Thử lại camera' : 'Bật camera'}
              loading={phase === 'permission_pending'} disabled={cameraPending} icon="photo_camera"
              onPress={() => void session.openCamera(prepareCamera)} /> :
              <Button label={retaking ? 'Chụp lại ảnh' : captures.length ? 'Tiếp tục chụp' : 'Bắt đầu chụp'} icon="photo_camera"
                disabled={phase !== 'ready' || cameraPending || sampling} onPress={() => session.start(clock())} />}
            {!complete && showColors && <Card>
              <Text accessibilityRole="header" style={[type.titleSmall, styles.ink]}>Màu cho ảnh tiếp theo</Text>
              {Platform.OS !== 'web' && <>
                <Text style={styles.muted}>Camera trực tiếp giữ màu gốc. Chụp mẫu để thử màu mà không dùng ô ảnh.</Text>
                <Button label="Chụp mẫu thử màu" variant="secondary" loading={sampling}
                  disabled={phase !== 'ready' || cameraPending} onPress={() => void takeSample()} />
                {sampleError && <Text accessibilityRole="alert" style={styles.error}>Không lấy được ảnh mẫu. Hãy thử lại.</Text>}
              </>}
              <FilterPanel source={(mounted && sample) || captures.at(-1)?.uri} value={captureColor}
                sampleOnly={Platform.OS !== 'web'} comparing={compare}
                onApply={() => { setShowColors(false); scroll.current?.scrollTo({ y: 0 }); }}
                change={(color) => { setFilterError(false); setCaptureColor(color); }} compare={setCompare} />
            </Card>}
            <Card>
              <View style={styles.frame}>
                {frame && <Image source={frame.images.primary.thumbnail}
                  style={styles.thumbnail} contentFit="contain" cachePolicy="memory-disk" accessible={false} />}
                <View style={styles.frameText}>
                  <Text style={[type.titleSmall, styles.ink]}>{frame?.name ?? 'Không khung'}</Text>
                  <Text style={styles.muted}>{label} · {count} ô ảnh</Text>
                </View>
              </View>
              <Text style={styles.muted}>Ảnh chụp được xử lý trên thiết bị.</Text>
              <Text style={[type.label, styles.ink]}>Hẹn giờ cho mỗi ảnh</Text>
              <View style={styles.actions}>{timers.map((value) => <Button key={value} label={`${value} giây`}
                variant={seconds === value ? 'primary' : 'secondary'} disabled={running || phase === 'starting' || cameraPending || complete}
                onPress={() => session.setTimer(value)} />)}</View>
              {mounted && <View style={styles.actions}>
                <Button label={showGrid ? 'Ẩn lưới' : 'Hiện lưới'} variant="secondary" onPress={() => setShowGrid(!showGrid)} />
                {session.canSwitch && <Button label="Đổi camera" icon="cameraswitch" variant="secondary"
                  disabled={phase !== 'ready' || cameraPending || sampling} onPress={session.switchCamera} />}
              </View>}
              {mounted && <Button label={running ? 'Dừng và giữ ảnh' : 'Tắt camera'} variant="tertiary" onPress={suspend} />}
              {frame ? <View style={styles.framePreview}>
                <Text accessibilityRole="header" style={[type.titleSmall, styles.ink]}>Xem trước khung ảnh</Text>
                <StudioCompositionPreview layout={layout} frame={frame} photos={photos}
                  maxHeight={desktop ? 300 : 240} testID="camera-composition" />
              </View> : <View style={styles.slots}>
                {Array.from({ length: count }, (_, index) => {
                  const photo = photos.find((item) => item.slotIndex === index);
                  return <View key={index} style={styles.slot}>
                    {photo ? <Image source={{ uri: photo.uri }} style={styles.slotImage} contentFit="cover"
                      cachePolicy="none" accessibilityLabel={`Ảnh đã chụp ô ${index + 1}`} /> :
                      <Text style={styles.muted}>{index + 1}</Text>}
                  </View>;
                })}
              </View>}
            </Card>
          </View>
        </View>
      </ResponsiveContainer>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas },
  scroll: { paddingVertical: spacing.lg },
  stack: { gap: spacing.md },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  columns: { gap: spacing.md },
  desktop: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 1, minWidth: 0, gap: spacing.sm },
  mobileMain: { flex: 0, flexShrink: 0 },
  desktopControls: { width: 370, gap: spacing.md },
  preview: { width: '100%', aspectRatio: 4 / 3, overflow: 'hidden', borderRadius: radius.lg,
    backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' },
  countdown: { ...StyleSheet.absoluteFill, backgroundColor: palette.scrim, alignItems: 'center', justifyContent: 'center' },
  previewLabel: { ...type.body, color: palette.onPrimary },
  countdownText: { ...type.display, color: palette.onPrimary },
  gridLine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.65)' },
  vertical: { width: 1, top: 0, bottom: 0 },
  horizontal: { height: 1, left: 0, right: 0 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  frame: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  frameText: { flex: 1, minWidth: 0 },
  framePreview: { alignItems: 'center', gap: spacing.sm },
  thumbnail: { width: 42, height: 50, borderRadius: radius.sm, backgroundColor: palette.linen },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { width: 56, height: 56, overflow: 'hidden', borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', backgroundColor: palette.linen },
  slotImage: { width: '100%', height: '100%' },
  ink: { color: palette.ink },
  muted: { ...type.bodySmall, color: palette.muted },
  progress: { ...type.label, color: palette.ink },
  error: { ...type.bodySmall, color: palette.error },
});
