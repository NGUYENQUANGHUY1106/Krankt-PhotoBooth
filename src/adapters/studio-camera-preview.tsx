import { CameraView } from 'expo-camera';
import { useImperativeHandle, useRef } from 'react';
import type { Ref } from 'react';
import { StyleSheet } from 'react-native';
import type { ColorEdit } from '../types/studio-edit';

export type StudioCameraHandle = { take(): Promise<{ uri: string; width: number; height: number } | undefined> };
export type StudioCameraProps = {
  cameraRef: Ref<StudioCameraHandle>;
  facing: 'front' | 'back';
  color: ColorEdit;
  onSample(uri: string): void;
  onFilterError(): void;
  onReady(): void;
  onError(): void;
};

export function StudioCameraPreview({ cameraRef, facing, onReady, onError }: StudioCameraProps) {
  const camera = useRef<CameraView>(null);
  useImperativeHandle(cameraRef, () => ({
    async take() {
      const photo = await camera.current?.takePictureAsync({ quality: 0.85, skipProcessing: false });
      return photo && { uri: photo.uri, width: photo.width, height: photo.height };
    },
  }), []);
  return <CameraView facing={facing} mirror={false} style={StyleSheet.absoluteFill}
    ref={camera} onCameraReady={onReady} onMountError={onError} />;
}
