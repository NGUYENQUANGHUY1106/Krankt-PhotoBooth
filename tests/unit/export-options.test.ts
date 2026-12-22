import { exportFilename, lowResolutionSlots } from '../../src/features/studio/export-options';
import type { StudioRenderInput } from '../../src/adapters/studio-renderer';
import type { SlotPhoto } from '../../src/stores/studio-session';

test('names exports by local date/time and reports only slots upscaled at the requested size', () => {
  expect(exportFilename('jpg', new Date(2026, 11, 9, 8, 7, 6))).toBe('krankt-photobooth-20261209-080706.jpg');
  const photos: StudioRenderInput['photos'] = [0, 1].map((slot) => ({
    uri: `file:///fixture-${slot}.jpg`, filter: 'original', flip: false,
    destination: { x: 20, y: 700 * slot, width: 900, height: 500 },
  }));
  const captures: SlotPhoto[] = photos.map(({ uri }, slotIndex) => ({
    uri, slotIndex, width: slotIndex === 0 ? 450 : 900, height: 500, facing: 'front', orientation: 'landscape',
  }));
  expect(lowResolutionSlots(photos, captures, 1)).toEqual([1]);
  expect(lowResolutionSlots(photos, captures, 0.5)).toEqual([]);
});
