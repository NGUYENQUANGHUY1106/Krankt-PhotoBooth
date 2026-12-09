import { Image } from 'expo-image';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { prepareCamera } from '../../adapters/camera';
import { StudioCameraPreview } from '../../adapters/studio-camera-preview';
import type { StudioCameraHandle } from '../../adapters/studio-camera-preview';
import { Button } from '../../components/actions';
import { Card } from '../../components/cards';
import { Modal } from '../../components/feedback';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { layouts } from '../catalog/catalog-data';
import type { FrameSnapshot } from '../catalog/catalog-data';
import { useStudio } from '../catalog/catalog-provider';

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

function LiveOverlay({ frame }: { frame: FrameSnapshot }) {
  const [useFallback, setUseFallback] = useState(false);
  const source = useFallback ? frame.images.fallback?.overlay : frame.images.primary.overlay;
  if (!source) return null;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Image source={source} style={StyleSheet.absoluteFill} contentFit="contain" cachePolicy="memory-disk"
      accessibilityLabel="Lớp phủ khung ảnh" onError={() => setUseFallback(true)} />
  </View>;
}

export function CameraStudio() {
  const router = useRouter();
  const { desktop } = useLayout();
  const session = useStudio((state) => state);
  const { cameraId, cameraPending, captures, deadline, facing, frame, layout, message, phase, seconds,
    cameraFailed, cameraReady, captureDue, suspend } = session;
  const view = useRef<StudioCameraHandle>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const running = phase === 'countdown' || phase === 'capturing';
  const mounted = phase === 'starting' || phase === 'ready' || running;
  const onCameraReady = useCallback(() => cameraReady(cameraId), [cameraId, cameraReady]);
  const onCameraError = useCallback(() => cameraFailed(cameraId, Platform.OS !== 'web'), [cameraId, cameraFailed]);

  useFocusEffect(useCallback(() => {
    const background = AppState.addEventListener('change', (state) => {
      if (state === 'background' || (Platform.OS === 'web' && state !== 'active')) suspend();
    });
    const onVisibility = () => { if (document.hidden) suspend(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', onVisibility);
    return () => {
      background.remove();
      if (Platform.OS === 'web') document.removeEventListener('visibilitychange', onVisibility);
      suspend();
    };
  }, [suspend]));

  useEffect(() => {
    if (phase !== 'starting') return;
    const timeout = setTimeout(() => cameraFailed(cameraId), 12_000);
    return () => clearTimeout(timeout);
  }, [cameraFailed, cameraId, phase]);

  useEffect(() => {
    if (deadline === null) return;
    const update = () => {
      setRemaining(Math.max(1, Math.ceil((deadline - clock()) / 1000)));
      void captureDue(clock, async () => view.current?.take());
    };
    const timer = setInterval(update, 80);
    update();
    return () => clearInterval(timer);
  }, [captureDue, deadline]);

  if (!layout || (frame && layout !== frame.layout)) return <Redirect href="/studio/layout" />;
  const { count, label } = layouts[layout];
  if (captures.length === count) return <Redirect href="/studio/review" />;

  const setup = !mounted && phase !== 'review';
  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.scroll}>
      <ResponsiveContainer style={styles.stack}>
        <View style={styles.top}>
          <Button label="Quay lại" icon="arrow_back" variant="tertiary" onPress={() => {
            suspend();
            router.replace('/studio/ready');
          }} />
          <Text accessibilityRole="header" style={[type.headlineSmall, styles.ink]}>Camera Studio</Text>
        </View>
        <View style={[styles.columns, desktop && styles.desktop]}>
          <View style={styles.main}>
            <View style={styles.preview}>
              {mounted ? <StudioCameraPreview key={cameraId} cameraRef={view} facing={facing}
                onReady={onCameraReady} onError={onCameraError} /> :
                <Text style={styles.previewLabel}>Camera đang tắt</Text>}
              {mounted && frame && <LiveOverlay key={frame.frameVersionId} frame={frame} />}
              {mounted && showGrid && <PortraitGrid />}
              {phase === 'countdown' && <View pointerEvents="none" style={styles.countdown}>
                <Text accessibilityRole="timer" style={styles.countdownText}>{remaining || seconds}</Text>
              </View>}
              {phase === 'capturing' && <View pointerEvents="none" style={styles.countdown}>
                <Text style={styles.previewLabel}>Đang chụp…</Text>
              </View>}
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.progress}>Đã chụp {captures.length}/{count} ảnh</Text>
            {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
          </View>
          <Card style={desktop ? styles.desktopControls : undefined}>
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
              variant={seconds === value ? 'primary' : 'secondary'} disabled={running || phase === 'starting' || cameraPending}
              onPress={() => session.setTimer(value)} />)}</View>
            {mounted && <View style={styles.actions}>
              <Button label={showGrid ? 'Ẩn lưới' : 'Hiện lưới'} variant="secondary" onPress={() => setShowGrid(!showGrid)} />
              {session.canSwitch && <Button label="Đổi camera" icon="cameraswitch" variant="secondary"
                disabled={phase !== 'ready' || cameraPending} onPress={session.switchCamera} />}
            </View>}
            {setup ? <Button label={phase === 'error' ? 'Thử lại camera' : 'Bật camera'}
              loading={phase === 'permission_pending'} disabled={cameraPending} icon="photo_camera"
              onPress={() => void session.openCamera(prepareCamera)} /> :
              <Button label={captures.length ? 'Tiếp tục chụp' : 'Bắt đầu chụp'} icon="photo_camera"
                disabled={phase !== 'ready' || cameraPending} onPress={() => session.start(clock())} />}
            {mounted && <Button label={running ? 'Dừng và giữ ảnh' : 'Tắt camera'} variant="tertiary" onPress={suspend} />}
            <View style={styles.slots}>
              {Array.from({ length: count }, (_, index) => <View key={index} style={styles.slot}>
                {captures[index] ? <Image source={{ uri: captures[index].uri }} style={styles.slotImage} contentFit="cover"
                  cachePolicy="none" accessibilityLabel={`Ảnh đã chụp ô ${index + 1}`} /> :
                  <Text style={styles.muted}>{index + 1}</Text>}
              </View>)}
            </View>
          </Card>
        </View>
      </ResponsiveContainer>
    </ScrollView>
  </SafeAreaView>;
}

export function StudioReviewHandoff() {
  const router = useRouter();
  const layout = useStudio((state) => state.layout);
  const captures = useStudio((state) => state.captures);
  const restart = useStudio((state) => state.restart);
  const [confirm, setConfirm] = useState(false);
  if (!layout) return <Redirect href="/studio/layout" />;
  const { count } = layouts[layout];
  if (captures.length !== count) return <Redirect href="/studio/camera" />;
  return <SafeAreaView style={styles.screen}>
    <ResponsiveContainer style={styles.scroll}>
      <Card>
        <Text accessibilityRole="header" style={[type.headlineSmall, styles.ink]}>Ảnh đã sẵn sàng để xem lại</Text>
        <Text style={styles.progress}>Đã chụp đủ {captures.length}/{count} ảnh</Text>
        <Button label="Bắt đầu phiên mới" onPress={() => setConfirm(true)} />
        <Button label="Về trang chủ" variant="secondary" onPress={() => router.replace('/home')} />
      </Card>
    </ResponsiveContainer>
    {confirm && <Modal visible title="Bắt đầu phiên mới?" onClose={() => setConfirm(false)}>
      <Text style={styles.muted}>Ảnh tạm của phiên này sẽ được xóa.</Text>
      <Button label="Xóa ảnh tạm và tiếp tục" onPress={restart} />
      <Button label="Giữ ảnh hiện tại" variant="secondary" onPress={() => setConfirm(false)} />
    </Modal>}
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
  desktopControls: { width: 320 },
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
