import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import type { SlotPhoto } from '../../stores/studio-session';
import { palette, radius, type } from '../../theme/tokens';
import type { FrameSnapshot, LayoutId } from '../catalog/catalog-data';
import { studioComposition } from './studio-composition';
import { StudioFrameOverlay } from './studio-frame-overlay';

export function StudioCompositionPreview({ layout, frame, photos, maxHeight, testID }: {
  layout: LayoutId;
  frame?: FrameSnapshot;
  photos: readonly (SlotPhoto | undefined)[];
  maxHeight: number;
  testID: string;
}) {
  const { width, height, slots, backgroundColor } = studioComposition(layout, frame);
  return <View testID={testID} style={[styles.composition, {
    width: Math.min(200, maxHeight * width / height), aspectRatio: width / height, backgroundColor,
  }]}>
    {slots.map(({ slot_index: index, x, y, w, h }) => {
      const photo = photos.find((item) => item?.slotIndex === index);
      return <View key={index} testID={`${testID}-slot-${index + 1}`} style={[styles.slot, {
        left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`,
      }]}>
        {photo ? <Image source={{ uri: photo.uri }} contentFit="cover" style={StyleSheet.absoluteFill}
          accessible={false} cachePolicy="none" enforceEarlyResizing /> : <Text style={styles.number}>{index + 1}</Text>}
      </View>;
    })}
    {frame && <StudioFrameOverlay key={frame.frameVersionId} frame={frame} />}
  </View>;
}

const styles = StyleSheet.create({
  composition: { position: 'relative', maxWidth: '100%', overflow: 'hidden',
    borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm },
  slot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: palette.linen },
  number: { ...type.bodySmall, color: palette.muted },
});
