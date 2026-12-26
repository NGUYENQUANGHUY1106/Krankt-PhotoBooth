import { bounds, clamp, designs, freshId, makeLayer, rotate } from './document';
import type { Layer, Point, Sheet, Space } from './document';

export function picked(d: Sheet, ids: string[]) {
  const groups = new Set(d.layers.filter((l) => ids.includes(l.id) && l.group).map((l) => l.group));
  return d.layers.filter((l) => ids.includes(l.id) || groups.has(l.group));
}
export function reorder(d: Sheet, id: string, to: number) {
  const layers = d.layers.slice(),
    from = layers.findIndex((l) => l.id === id);
  if (from < 0 || layers[from].locked) return d;
  layers.splice(to, 0, ...layers.splice(from, 1));
  return { ...d, layers };
}
export function duplicate(d: Sheet, ids: string[]) {
  const copies = picked(d, ids)
    .filter((l) => !l.locked)
    .map((l) => ({ ...l, group: undefined, template: false, id: freshId(), x: l.x + 0.025, y: l.y + 0.025 }));
  return { sheet: { ...d, layers: [...d.layers, ...copies] }, ids: copies.map((l) => l.id) };
}
export function align(d: Sheet, ids: string[], key: string, space?: Space) {
  const layers = picked(d, ids).filter((l) => !l.locked && !l.hidden);
  if (layers.some((l) => l.target !== layers[0].target)) return d;
  const horizontal = ['Trái', 'Phải', 'Giữa ngang', 'Đều ngang'].includes(key),
    axis = horizontal ? 'x' : 'y';
  layers.sort((a, b) => a[axis] - b[axis]);
  const ratio = space ? Math.abs(space.sx / space.sy) : designs[d.layout].width / designs[d.layout].height;
  const sizes = layers.map((l) => {
    const angle = (l.angle * Math.PI) / 180,
      cos = Math.abs(Math.cos(angle)),
      sin = Math.abs(Math.sin(angle));
    return (horizontal ? l.w * cos + l.h * sin : (l.h * cos + l.w * sin) * ratio) * 0.5;
  });
  const left = Math.min(...layers.map((l, i) => l[axis] - sizes[i])),
    right = Math.max(...layers.map((l, i) => l[axis] + sizes[i]));
  return {
    ...d,
    layers: d.layers.map((l) => {
      const i = layers.indexOf(l);
      if (i < 0) return l;
      const val = key.startsWith('Đều')
        ? layers[0][axis] + ((layers.at(-1)![axis] - layers[0][axis]) * i) / Math.max(layers.length - 1, 1)
        : key.startsWith('Giữa')
          ? (left + right) / 2
          : ['Trái', 'Trên'].includes(key)
            ? left + sizes[i]
            : right - sizes[i];
      return { ...l, [axis]: val };
    }),
  };
}
export function move(l: Layer, t: Space, center: Point, delta: Point, scale: number, angle: number) {
  const b = bounds(l, t),
    q = rotate({ x: (b.x - center.x) * scale, y: (b.y - center.y) * scale }, angle);
  return {
    ...l,
    ...t.inverse({ x: center.x + q.x + delta.x, y: center.y + q.y + delta.y }),
    w: l.w * scale,
    h: l.h * scale,
    angle: (l.angle + angle) % 360,
  };
}
export type Brush = { pen: string; thickness: number; color: string; opacity: number };
export function drawStroke(d: Sheet, brush: Brush, points: Point[], id: string, selected?: Layer, space?: Space) {
  const { pen, thickness, color, opacity } = brush;
  if (pen === 'Tẩy') {
    if (!selected?.ink || selected.locked || selected.hidden || !space) return d;
    const b = bounds(selected, space);
    const local = points.map((p) => {
      const q = rotate({ x: p.x - b.x, y: p.y - b.y }, -b.angle);
      return {
        x: (q.x / b.w) * Math.sign(space.sx) * (selected.flipX ? -1 : 1),
        y: (q.y / b.w) * Math.sign(space.sy) * (selected.flipY ? -1 : 1),
      };
    });
    const ink = { ...selected.ink, erasures: [...selected.ink.erasures, { points: local, width: thickness / b.w }] };
    return { ...d, layers: d.layers.map((l) => (l === selected ? { ...l, ink } : l)) };
  }
  const size = designs[d.layout],
    xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2,
    cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const w = Math.max(...xs) - Math.min(...xs) + thickness * 2,
    h = Math.max(...ys) - Math.min(...ys) + thickness * 2;
  const local = points.map((p) => ({ x: (p.x - cx) / w, y: (p.y - cy) / w }));
  const l = makeLayer(pen, {
    id,
    color,
    opacity: pen === 'Dạ quang' ? opacity * 0.45 : opacity,
    x: cx / size.width,
    y: cy / size.height,
    w: w / size.width,
    h: h / size.width,
    ink: { pen, points: local, thickness: thickness / w, erasures: [] },
  });
  return { ...d, layers: [...d.layers, l] };
}
export const snapAngle = (a: number) => (Math.abs(a - Math.round(a / 45) * 45) < 4 ? Math.round(a / 45) * 45 : a);
export const fitZoom = (z: number) => clamp(z, 0.5, 5);
