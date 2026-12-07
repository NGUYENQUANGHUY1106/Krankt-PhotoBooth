export type Rect = { x: number; y: number; width: number; height: number };
export type Layout = 'grid' | 'strip';

export function composition(layout: Layout) {
  const columns = layout === 'grid' ? 2 : 1;
  const rows = layout === 'grid' ? 3 : 4;
  const width = columns * 800;
  const height = 2400;
  const gap = 48;
  const slotWidth = (width - (columns + 1) * gap) / columns;
  const slotHeight = (height - 168 - (rows + 1) * gap) / rows;

  return {
    width,
    height,
    slots: Array.from({ length: columns * rows }, (_, index): Rect => ({
      x: gap + (index % columns) * (slotWidth + gap),
      y: gap + Math.floor(index / columns) * (slotHeight + gap),
      width: slotWidth,
      height: slotHeight,
    })),
  };
}

export function cover(width: number, height: number, slot: Rect): Rect {
  const scale = Math.max(slot.width / width, slot.height / height);
  const cropWidth = slot.width / scale;
  const cropHeight = slot.height / scale;
  return {
    x: (width - cropWidth) / 2,
    y: (height - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
  };
}
