import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { FrameSnapshot } from '../catalog/catalog-data';

export function StudioFrameOverlay({ frame }: { frame: FrameSnapshot }) {
  const [useFallback, setUseFallback] = useState(false);
  const source = useFallback ? frame.images.fallback?.overlay : frame.images.primary.overlay;
  if (!source) return null;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Image source={source} style={StyleSheet.absoluteFill} contentFit="contain" cachePolicy="memory-disk"
      accessibilityLabel="Lớp phủ khung ảnh" onError={() => setUseFallback(true)} />
  </View>;
}
