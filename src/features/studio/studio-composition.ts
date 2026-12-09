import { layouts } from '../catalog/catalog-data';
import type { FrameSnapshot, LayoutId } from '../catalog/catalog-data';
import { palette } from '../../theme/tokens';

export function studioComposition(layout: LayoutId, frame?: FrameSnapshot) {
  const { count, width, height } = layouts[layout];
  const columns = count === 6 ? 2 : 1;
  const rows = count / columns;
  const slots = frame?.slots ?? Array.from({ length: count }, (_, slot_index) => ({
    slot_index, x: 0.05 + (slot_index % columns) * 0.46, y: 0.04 + Math.floor(slot_index / columns) * 0.92 / rows,
    w: columns === 2 ? 0.44 : 0.9, h: 0.92 / rows - 0.02,
  }));
  return { width, height, slots, backgroundColor: frame?.backgroundColor ?? palette.paper };
}
