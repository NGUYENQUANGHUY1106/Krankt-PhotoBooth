import type { ColorEdit } from '../../types/studio-edit';
import type { StudioSession } from '../../stores/studio-session';
import type { FrameSnapshot, LayoutId } from '../catalog/catalog-data';

export type Point = { x: number; y: number };
export type Box = Point & { w: number; h: number };
type Layout = {
  name: string;
  width: number;
  height: number;
  cols: number;
  rows: number;
  hero?: boolean;
  classic?: LayoutId;
  caption?: number;
};
export const designs: Record<string, Layout> = {
  single: { name: 'Ảnh đơn', width: 1600, height: 2400, cols: 1, rows: 1 },
  two: { name: 'Duo dọc', width: 1600, height: 2400, cols: 1, rows: 2, classic: 'two' },
  three: { name: 'Dải 3 ảnh', width: 800, height: 2400, cols: 1, rows: 3, classic: 'three' },
  four: { name: 'Dải 4 ảnh', width: 800, height: 2400, cols: 1, rows: 4, classic: 'four' },
  pair: { name: 'Cặp ngang', width: 2400, height: 1600, cols: 2, rows: 1 },
  grid: { name: 'Lưới 2 × 2', width: 1600, height: 1600, cols: 2, rows: 2 },
  six: { name: 'Lưới 2 × 3', width: 1600, height: 2400, cols: 2, rows: 3, classic: 'six' },
  cover: { name: 'Ảnh bìa', width: 1600, height: 2400, cols: 2, rows: 3, hero: true },
  instant: { name: 'Polaroid', width: 1600, height: 1960, cols: 1, rows: 1, caption: 22 },
  square: { name: 'Vuông', width: 1600, height: 1600, cols: 1, rows: 1 },
  story: { name: 'Story 9:16', width: 1350, height: 2400, cols: 1, rows: 1 },
  trio: { name: 'Ba ngang', width: 2400, height: 1200, cols: 3, rows: 1 },
  wide: { name: 'Rạp phim', width: 2400, height: 1350, cols: 1, rows: 1 },
};
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const rad = (v: number) => (v * Math.PI) / 180;
export function rotate({ x, y }: Point, a: number) {
  const c = Math.cos(rad(a)),
    s = Math.sin(rad(a));
  return { x: c * x - s * y, y: s * x + c * y };
}
export const inside = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
export const freshId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
export const adjustments = ['Sáng', 'Tương phản', 'Bão hòa', 'Nhiệt độ', 'Sắc độ', 'Vùng sáng', 'Vùng tối', 'Độ nét'];
export const effects = ['Hạt phim', 'Tối góc', 'Rò sáng', 'Bụi phim', 'Lấp lánh', 'Glow', 'RGB split', 'CCD'];
export type Crop = { zoom: number; angle: number; mirrorX: boolean; mirrorY: boolean; fit: boolean; focus: Point };
export const centered: Crop = {
  zoom: 1,
  angle: 0,
  mirrorX: false,
  mirrorY: false,
  fit: false,
  focus: { x: 0.5, y: 0.5 },
};
export type Look = ColorEdit & { tune: Record<string, number> };
export type Placement = { id: string; source: number; crop: Crop; look: Look };
export const pens = [
  'Bút mực',
  'Dạ quang',
  'Neon',
  'Nét đứt',
  'Rải sao',
  'Rải tim',
  'Đường thẳng',
  'Mũi tên',
  'Hình tròn',
  'Chữ nhật',
  'Trái tim',
  'Tẩy',
];
export type Label = {
  text: string;
  face: number;
  align: number;
  tracking: number;
  leading: number;
  pad: number;
  round: number;
  size: number;
  bg: string;
  bubble?: boolean;
};
export type Ink = { pen: string; points: Point[]; thickness: number; erasures: { points: Point[]; width: number }[] };
export type Layer = Point & {
  id: string;
  name: string;
  target?: string;
  w: number;
  h: number;
  angle: number;
  flipX?: boolean;
  flipY?: boolean;
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
  group?: string;
  template?: boolean;
  color: string;
  outline: number;
  shadow: boolean;
  sticker?: string;
  image?: string;
  label?: Label;
  ink?: Ink;
};
export type Sheet = {
  version: 1;
  sessionId: string;
  layout: string;
  order: (string | null)[];
  placements: Placement[];
  layers: Layer[];
  frame?: string;
  trim?: number;
  margin: number;
  gap: number;
  round: number;
  border: number;
  edge: string;
  caption: number;
  paper: {
    pattern: string;
    color: string;
    accent: string;
    strength: number;
    size: number;
    direction: number;
    image?: string;
  };
};
export type Resources = { recent?: string[]; frames: Map<string, FrameSnapshot>; images: Map<string, Uint8Array> };
export function boxes(d: Sheet, assets?: Resources): Box[] {
  const { width, height, cols, rows, hero } = designs[d.layout];
  if (d.frame) {
    const frame = assets?.frames.get(d.frame);
    if (!frame) throw Error('Thiếu khung. Vui lòng chọn lại khung.');
    return frame.slots.map((s) => ({ x: s.x * width, y: s.y * height, w: s.w * width, h: s.h * height }));
  }
  const m = d.margin,
    g = d.gap;
  const w = (width - 2 * m - g * (cols - 1)) / cols,
    h = (height * (1 - d.caption / 100) - 2 * m - g * (rows - 1)) / rows;
  const all = Array.from({ length: cols * rows }, (_, i) => ({
    x: m + (i % cols) * (w + g),
    y: m + Math.floor(i / cols) * (h + g),
    w,
    h,
  }));
  return hero ? [{ x: m, y: m, w: 2 * w + g, h: 2 * h + g }, ...all.slice(-2)] : all;
}
export function reflow(d: Sheet, layout: string, frame?: FrameSnapshot): Sheet {
  const spec = designs[layout];
  const n = spec.hero ? 3 : spec.cols * spec.rows;
  const used = d.order.filter((v): v is string => !!v);
  const ids = [...used, ...d.placements.map((p) => p.id).filter((id) => !used.includes(id))];
  return {
    ...d,
    layout,
    frame: frame?.frameVersionId,
    trim: frame ? undefined : d.trim,
    caption: spec.caption ?? 6,
    order: Array.from({ length: n }, (_, i) => ids[i] ?? null),
  };
}
export function createSheet(studio: Pick<StudioSession, 'captures' | 'layout' | 'frame' | 'edits'>): Sheet {
  const placements = studio.captures.map(({ slotIndex: source }) => {
    const edit = studio.edits[source];
    return {
      id: freshId(),
      source,
      crop: { ...centered, mirrorX: !!edit?.flip },
      look: { filter: edit?.filter ?? 'original', amount: edit?.amount, tune: {} },
    };
  });
  return reflow(
    {
      version: 1,
      sessionId: freshId(),
      layout: 'single',
      order: [],
      placements,
      layers: [],
      margin: 50,
      gap: 26,
      round: 0,
      border: 0,
      edge: '#ffffff',
      caption: 6,
      paper: { pattern: 'Màu đơn', color: '#FFFDF9', accent: '#E39999', strength: 55, size: 64, direction: 45 },
    },
    studio.layout!,
    studio.frame,
  );
}
export function assign(d: Sheet, slot: number, id: string | null, repeat = false) {
  const order = d.order.slice(),
    placements = d.placements.slice();
  if (repeat && id) {
    const next = { ...placements.find((p) => p.id === id)!, id: freshId() };
    placements.push(next);
    id = next.id;
  }
  const from = id ? order.indexOf(id) : -1;
  if (from >= 0) order[from] = order[slot];
  order[slot] = id;
  return { ...d, order, placements };
}
// The rotated viewport projected onto both axes of the original bounds the crop center.
export function transform(b: Box, source: { width: number; height: number }, crop: Crop) {
  const { width: w, height: h } = source;
  const a = Math.abs(Math.cos(rad(crop.angle))),
    s = Math.abs(Math.sin(rad(crop.angle)));
  const xSpan = b.w * a + b.h * s,
    ySpan = b.h * a + b.w * s;
  const scale = crop.fit
    ? Math.min(b.w / (w * a + h * s), b.h / (w * s + h * a)) * crop.zoom
    : Math.max(xSpan / w, ySpan / h) * Math.max(1, crop.zoom);
  const sx = scale * w * (crop.mirrorX ? -1 : 1),
    sy = scale * h * (crop.mirrorY ? -1 : 1);
  const limit = (f: number, span: number) =>
    crop.fit ? 0.5 : clamp(f, Math.min(0.5, span / 2), Math.max(0.5, 1 - span / 2));
  const fx = limit(crop.focus.x, xSpan / Math.abs(sx)),
    fy = limit(crop.focus.y, ySpan / Math.abs(sy));
  const cx = b.x + b.w / 2,
    cy = b.y + b.h / 2;
  return {
    cx,
    cy,
    sx,
    sy,
    fx,
    fy,
    angle: crop.angle,
    map: (p: Point) => {
      const q = rotate({ x: (p.x - fx) * sx, y: (p.y - fy) * sy }, crop.angle);
      return { x: q.x + cx, y: q.y + cy };
    },
    inverse: (p: Point) => {
      const q = rotate({ x: p.x - cx, y: p.y - cy }, -crop.angle);
      return { x: q.x / sx + fx, y: q.y / sy + fy };
    },
  };
}
export type Space = ReturnType<typeof transform>;
export function plane(
  d: Sheet,
  target: string | undefined,
  slots: Box[],
  sources: readonly { width: number; height: number }[],
) {
  if (!target) {
    const { width: w, height: h } = designs[d.layout];
    return transform({ x: 0, y: 0, w, h }, { width: w, height: h }, centered);
  }
  const b = slots[d.order.indexOf(target)],
    p = d.placements.find((item) => item.id === target);
  if (b && p) return transform(b, sources[p.source], p.crop);
}
export function bounds(l: Layer, t: Space) {
  return { ...t.map(l), w: l.w * Math.abs(t.sx), h: l.h * Math.abs(t.sx), angle: l.angle + t.angle };
}
export function hit(l: Layer, t: Space, p: Point) {
  const b = bounds(l, t),
    q = rotate({ x: p.x - b.x, y: p.y - b.y }, -b.angle);
  return l.opacity > 0 && !l.hidden && !l.locked && Math.abs(q.x) <= b.w / 2 && Math.abs(q.y) <= b.h / 2;
}
export function makeLayer(name: string, props: Partial<Layer> = {}): Layer {
  return {
    name,
    id: freshId(),
    x: 0.5,
    y: 0.5,
    w: 0.24,
    h: 0.24,
    angle: 0,
    color: '#8E2424',
    opacity: 100,
    outline: 0,
    shadow: false,
    ...props,
  };
}
export type History = { past: Sheet[]; now: Sheet; future: Sheet[]; revision: number; batch?: string };
export const initial = (now: Sheet): History => ({ now, past: [], future: [], revision: 0 });
export function commit(h: History, now: Sheet, batch?: string): History {
  if (now === h.now) return h;
  return {
    past: batch && h.batch === batch ? h.past : [...h.past.slice(-59), h.now],
    now,
    future: [],
    revision: h.revision + 1,
    batch,
  };
}
export function travel(h: History, redo = false): History {
  const stack = redo ? h.future : h.past,
    now = stack.at(-1);
  if (!now) return h;
  return {
    now,
    past: redo ? [...h.past, h.now] : stack.slice(0, -1),
    future: redo ? stack.slice(0, -1) : [...h.future, h.now],
    revision: h.revision + 1,
  };
}
export function serialize(h: History) {
  return JSON.stringify({ revision: h.revision, sheet: h.now });
}
export function restore(raw: string, sessionId: string) {
  const { revision, sheet } = JSON.parse(raw);
  if (sheet?.version !== 1 || sheet.sessionId !== sessionId || !designs[sheet.layout]) throw Error('Sai phiên');
  return { ...initial(sheet), revision };
}
