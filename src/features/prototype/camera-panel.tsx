import { CameraView } from 'expo-camera';
import type { CameraCapturedPicture, CameraType } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { AppState, Button, Platform, StyleSheet, Text, View } from 'react-native';
import { prepareCamera } from '../../adapters/camera';
import { removeTemporaryImage } from '../../adapters/local-image';
import { colors } from '../../theme/colors';

type Props = {
  onCapture: (photo: CameraCapturedPicture) => void;
  onActiveChange: (active: boolean) => void;
  disabled: boolean;
};

export function CameraPanel({ onCapture, onActiveChange, disabled }: Props) {
  const camera = useRef<CameraView>(null);
  const run = useRef(0);
  const pending = useRef(false);
  const previousFacing = useRef<CameraType | null>(null);
  const [facing, setFacing] = useState<CameraType>('front');
  const [canSwitch, setCanSwitch] = useState(false);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    onActiveChange(open || busy);
  }, [open, busy, onActiveChange]);

  useEffect(() => {
    function suspend() {
      run.current += 1;
      setOpen(false);
      setReady(false);
    }
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || (Platform.OS === 'web' && state !== 'active')) suspend();
    });
    return () => {
      run.current += 1;
      subscription.remove();
    };
  }, []);

  async function start() {
    if (disabled || pending.current) return;
    pending.current = true;
    const current = ++run.current;
    setBusy(true);
    setMessage('');
    try {
      const switchable = await prepareCamera();
      if (run.current !== current) return;
      previousFacing.current = null;
      setCanSwitch(switchable);
      setFacing('front');
      setOpen(true);
    } catch (error) {
      if (run.current === current) setMessage(error instanceof Error ? error.message : 'Không mở được camera.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function capture() {
    if (disabled || !ready || !camera.current || pending.current) return;
    pending.current = true;
    const current = run.current;
    setBusy(true);
    setMessage('');
    try {
      const photo = await camera.current.takePictureAsync({ quality: 1, skipProcessing: false });
      if (!photo) throw new Error('Camera không trả về ảnh.');
      if (run.current === current) {
        onCapture(photo);
        setReady(false);
        setOpen(false);
      } else {
        removeTemporaryImage(photo.uri);
      }
    } catch {
      if (run.current === current) setMessage('Chụp ảnh thất bại. Hãy thử lại.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function switchFacing() {
    previousFacing.current = facing;
    setMessage('');
    setReady(false);
    setFacing(facing === 'front' ? 'back' : 'front');
  }

  function onMountError() {
    setReady(false);
    if (previousFacing.current) {
      setFacing(previousFacing.current);
      previousFacing.current = null;
      setCanSwitch(false);
      setMessage('Camera còn lại không khả dụng trên thiết bị này.');
    } else if (Platform.OS !== 'web' && facing === 'front' && canSwitch) {
      setCanSwitch(false);
      setFacing('back');
    } else {
      setOpen(false);
      setMessage('Không bật được camera. Hãy kiểm tra thiết bị và quyền truy cập.');
    }
  }

  return (
    <View style={styles.panel}>
      {open ? (
        <>
          <CameraView
            key={facing}
            ref={camera}
            facing={facing}
            mirror={false}
            style={styles.camera}
            onCameraReady={() => { previousFacing.current = null; setReady(true); }}
            onMountError={onMountError}
          />
          <Button title="Chụp ảnh" onPress={() => void capture()} disabled={busy || !ready} />
          {canSwitch && <Button title="Đổi camera" onPress={switchFacing} disabled={busy || !ready} />}
          <Button title="Tắt camera" disabled={busy} onPress={() => { setOpen(false); setReady(false); }} />
        </>
      ) : <Button title="Bật camera" onPress={() => void start()} disabled={busy || disabled} />}
      {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8 },
  camera: { width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.text },
  error: { color: colors.error },
});
