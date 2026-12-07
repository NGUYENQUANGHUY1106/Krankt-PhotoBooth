import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Button, Text } from 'react-native';
import type { ComponentType } from 'react';

export default function WebPrototype({ onClose }: { onClose: () => void }) {
  const [Screen, setScreen] = useState<ComponentType<{ onClose: () => void }>>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await LoadSkiaWeb({ locateFile: () => '/canvaskit.wasm' });
        const screen = await import('./prototype-screen');
        if (active) setScreen(() => screen.default);
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  if (failed) {
    return (
      <>
        <Text accessibilityRole="alert">Không thể tải CanvasKit. Kiểm tra /canvaskit.wasm và tải lại trang.</Text>
        <Button title="Quay lại" onPress={onClose} />
      </>
    );
  }
  return Screen ? <Screen onClose={onClose} /> : <ActivityIndicator accessibilityLabel="Đang tải CanvasKit" />;
}
