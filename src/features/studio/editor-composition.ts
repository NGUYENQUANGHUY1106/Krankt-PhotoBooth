import type { StudioRenderInput } from '../../adapters/studio-renderer';
import type { SlotPhoto, StudioSession } from '../../stores/studio-session';
import { defaultPhotoEdit } from '../../types/studio-edit';
import { validateSlots } from '../catalog/catalog-data';
import type { FrameSnapshot, LayoutId } from '../catalog/catalog-data';
import { studioComposition } from './studio-composition';

export function makeEditorComposition(layout: LayoutId, frame: FrameSnapshot | undefined, captures: readonly SlotPhoto[],
  edits: StudioSession['edits']): StudioRenderInput {
  const { width, height, slots, backgroundColor } = studioComposition(layout, frame);
  if (frame && (frame.layout !== layout || frame.width !== width || frame.height !== height)) {
    throw new Error('Khung không tương thích với bố cục.');
  }
  return {
    width, height, backgroundColor, overlay: frame?.overlayBytes() ?? null,
    photos: validateSlots(slots, layout).map(({ slot_index: slot, x, y, w, h }) => {
      const photo = captures[slot];
      if (photo?.slotIndex !== slot) throw new Error('Phiên chụp chưa đủ ảnh.');
      return { uri: photo.uri, ...(edits[slot] ?? defaultPhotoEdit),
        destination: { x: x * width, y: y * height, width: w * width, height: h * height } };
    }),
  };
}
