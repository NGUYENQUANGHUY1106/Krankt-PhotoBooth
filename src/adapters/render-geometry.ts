export type Rect = { x: number; y: number; width: number; height: number };

export function cover(width: number, height: number, slot: Rect): Rect {
  const scale = Math.max(slot.width / width, slot.height / height);
  const cropWidth = slot.width / scale;
  const cropHeight = slot.height / scale;
  return { x: (width - cropWidth) / 2, y: (height - cropHeight) / 2, width: cropWidth, height: cropHeight };
}
