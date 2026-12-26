import {
  assign,
  boxes,
  bounds,
  centered,
  commit,
  createSheet,
  designs,
  hit,
  initial,
  makeLayer,
  plane,
  reflow,
  restore,
  serialize,
  transform,
  travel,
} from '../../src/features/decoration/document';
import { align, drawStroke, duplicate, move, reorder } from '../../src/features/decoration/operations';
import { processPhoto } from '../../src/features/decoration/pixels';
import { applyRecipe, stickerLayer } from '../../src/features/decoration/styles';
import { slug, stickers } from '../../src/features/decoration/stickers';
import { createStudioSession } from '../../src/stores/studio-session';
const captures = Array.from({ length: 6 }, (_, slotIndex) => ({
  slotIndex,
  width: 1280,
  height: 720,
  uri: 'blob:test' + slotIndex,
  orientation: 'landscape' as const,
  facing: 'front' as const,
}));
const original = () => createSheet({ captures, layout: 'six', edits: {} });
test('E02–05 reversible placements and independent copies', () => {
  const d = original(),
    a = d.order[0]!,
    b = d.order[1]!;
  const strip = assign(reflow(d, 'four'), 1, d.order[5]);
  expect(strip.order).toEqual([a, d.order[5], d.order[2], d.order[3]]);
  expect(strip.placements.find((p) => p.id === b)).toBeTruthy();
  const twice = assign(strip, 2, a, true);
  const changed = {
    ...twice,
    placements: twice.placements.map((p) =>
      p.id === a ? { ...p, look: { filter: 'mono' as const, tune: {} }, crop: { ...p.crop, zoom: 2 } } : p,
    ),
  };
  const copy = changed.placements.find((p) => p.id === changed.order[2])!;
  expect(copy).toMatchObject({ source: 0, crop: { zoom: 1 }, look: { filter: 'original' } });
  expect(changed.placements[0].look.filter).toBe('mono');
  const ears = { ...stickerLayer('Tai thỏ'), target: a },
    caption = makeLayer('text', { y: 0.95 });
  changed.layers = [ears, caption];
  const swapped = assign(changed, 3, a);
  const y = (doc: typeof d, l: typeof caption) => bounds(l, plane(doc, l.target, boxes(doc), captures)!).y;
  expect(y(swapped, ears)).toBeGreaterThan(y(changed, ears));
  expect(y(swapped, caption)).toBe(y(changed, caption));
  const grid = reflow(swapped, 'grid'),
    pair = reflow(grid, 'pair');
  const h = commit(commit(initial(swapped), grid), pair);
  expect(travel(h).now).toEqual(grid);
  expect(travel(travel(h)).now).toEqual(swapped);
  expect(travel(travel(h), true).now).toEqual(pair);
  expect(pair.placements).toBe(swapped.placements);
  expect(plane(pair, a, boxes(pair), captures)).toBeUndefined();
  expect(assign(pair, 0, a).layers).toContain(ears);
});
test('Every cover crop covers four corners at any angle, mirror and focal point', () => {
  for (const id of Object.keys(designs))
    for (const b of boxes(reflow(original(), id)))
      for (const angle of [0, 17, 45, 90, 136, 314]) {
        const t = transform(b, captures[0], { ...centered, angle, mirrorX: true, focus: { x: 1, y: 0 } });
        for (const x of [b.x, b.x + b.w])
          for (const y of [b.y, b.y + b.h]) {
            const q = t.inverse({ x, y });
            for (const n of [q.x, q.y]) expect(n >= -1e-8 && n <= 1 + 1e-8).toBe(true);
            expect(t.map(q).x).toBeCloseTo(x);
            expect(t.map(q).y).toBeCloseTo(y);
          }
      }
});
test('E06 selection, transforms, group, order, undo, invisibility', () => {
  const d = original(),
    t = plane(d, undefined, boxes(d), captures)!;
  d.layers = stickers
    .slice(0, 30)
    .map((s, i) => ({ ...stickerLayer(s.id), x: i / 30, group: i < 3 ? 'g' : undefined }));
  const l = d.layers[0],
    b = bounds(l, t);
  expect(hit(l, t, b)).toBe(true);
  expect(hit({ ...l, locked: true }, t, b)).toBe(false);
  expect(hit({ ...l, hidden: true }, t, b)).toBe(false);
  const rotated = move(l, t, b, { x: 10, y: 15 }, 1.5, 90);
  expect(bounds(rotated, t)).toMatchObject({ x: b.x + 10, y: b.y + 15, angle: 90 });
  expect(duplicate(d, [l.id]).sheet.layers).toHaveLength(33);
  expect(align(d, [l.id], 'Trái').layers[2].x).toBeCloseTo(0);
  expect(reorder(d, l.id, 29).layers[29]).toBe(l);
  expect(travel(commit(initial(d), { ...d, layers: [] })).now.layers).toHaveLength(30);
});
test('E07 VN and English search', () => {
  for (const term of ['trai tim', 'cute', 'no', 'meo', 'kinh', 'sinh nhat'])
    expect(stickers.some((s) => s.keywords.includes(slug(term)))).toBe(true);
});
test('E09 eraser is scoped to selected stroke and reversible', () => {
  const b = { pen: 'Neon', color: '#FFFFFF', opacity: 90, thickness: 16 };
  const points = [
    { x: 8, y: 4 },
    { x: 35, y: 12 },
  ];
  const d = drawStroke(original(), b, points, 'ink');
  const next = drawStroke(
    d,
    { ...b, pen: 'Tẩy' },
    points,
    'erase',
    d.layers[0],
    plane(d, undefined, boxes(d), captures),
  );
  expect(next.layers[0].ink?.erasures).toHaveLength(1);
  expect(next.placements).toBe(d.placements);
  expect(travel(commit(initial(d), next)).now.layers[0].ink?.erasures).toHaveLength(0);
});
test('E10 E11 E12 history batching, neutral and recipe previews', () => {
  const d = original();
  let h = initial(d);
  for (let i = 100; i >= 0; i--) h = commit(h, { ...d, margin: i }, 'slider');
  expect(h.past).toHaveLength(1);
  const raw = Uint8Array.of(22, 134, 255, 255),
    src = raw.slice();
  processPhoto(raw, 1, 1, { filter: 'soft-linen', amount: 0, tune: {} }, 1, 1);
  expect(raw).toEqual(src);
  const a = applyRecipe(d, 0),
    b = applyRecipe(a, 1),
    c = applyRecipe(b, 2);
  expect(c.layers).toHaveLength(3);
  expect(d.layers).toHaveLength(0);
  expect(travel(commit(initial(d), c)).now).toBe(d);
});
test('E13 E16 draft version, undo limit, redo invalidation and session cleanup', () => {
  const d = original();
  let h = initial(d);
  for (let i = 0; i < 80; i++) h = commit(h, { ...d, margin: i });
  expect(h.past).toHaveLength(60);
  expect(commit(travel(h), d).future).toHaveLength(0);
  expect(restore(serialize(h), d.sessionId).now).toEqual(h.now);
  expect(() => restore(serialize(h), 'other')).toThrow();
  const s = createStudioSession().getState();
  s.decoration.history = h;
  s.decoration.images.set('private', new Uint8Array([1]));
  s.dispose();
  expect(s.decoration.history).toBeUndefined();
  expect(s.decoration.images.size).toBe(0);
});
