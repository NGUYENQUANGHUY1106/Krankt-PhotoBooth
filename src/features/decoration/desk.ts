import { useEffect, useRef, useState } from 'react';
import type { StudioSession } from '../../stores/studio-session';
import type { IconName } from '../../components/icon';
import {
  assign,
  boxes,
  centered,
  commit,
  createSheet,
  designs,
  freshId,
  initial,
  makeLayer,
  plane,
  travel,
} from './document';
import type { History, Layer, Look, Placement, Point, Sheet } from './document';
import { duplicate, picked, reorder, move } from './operations';
import { pickImage } from './images';
import type { Engine } from './images';
import { label, stickerLayer } from './styles';
import { library } from './stickers';
export const tools: Record<string, IconName> = {
  'Bố cục': 'grid_view',
  Ảnh: 'photo_library',
  Filter: 'palette',
  Sticker: 'sticker',
  Chữ: 'title',
  Vẽ: 'brush',
  Khung: 'filter_frames',
  Nền: 'image',
  'Hiệu ứng': 'tune',
  Lớp: 'layers',
  Mẫu: 'auto_fix_high',
};
export const neutral: Look = { filter: 'original', tune: {} };
export const home = { x: 0, y: 0, z: 1 };
export function useDesk(studio: StudioSession, engine: Engine) {
  const assets = studio.decoration;
  const [history, setHistory] = useState(() => assets.history ?? initial(createSheet(studio)));
  const current = useRef(history);
  const [draft, preview] = useState<Sheet>();
  const [mode, setMode] = useState<'crop' | 'layout' | 'recipe'>();
  const [tool, changeTool] = useState('Bố cục');
  const [slot, setSlot] = useState(0);
  const [selection, select] = useState<string[]>([]);
  const [brush, setBrush] = useState({ pen: 'Bút mực', color: '#8E2424', thickness: 12, opacity: 100 });
  const [sample, setSample] = useState<{ change: (color: string) => void }>();
  const [recent, setRecent] = useState<string[]>([]);
  const [clipboard, copy] = useState<Look>();
  const [source, choose] = useState<string>();
  const [view, pan] = useState(home);
  const [compare, setCompare] = useState(false);
  const [guides, guide] = useState(false);
  const [snap, magnet] = useState(true);
  const [notice, notify] = useState('');
  const [framePicker, openFrames] = useState(false);
  const [screen, show] = useState<'edit' | 'preview' | 'finish'>('edit');
  const [tried, tryRecipe] = useState<number>();
  const [replace, replacePrevious] = useState(true);
  const [expanded, expand] = useState(false);
  const [focusText, focus] = useState(0);
  const saved = draft ? 'Đang thử' : 'Đã giữ trong phiên';
  const [stamp] = useState(() => studio.captures[0]?.capturedAt ?? Date.now());
  const live = useRef(true),
    undoBatch = useRef(0);
  const cancelDrag = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useEffect(() => {
    assets.history = current.current;
  }, [assets]);
  function registerCancel(fn?: () => void) {
    cancelDrag.current = fn;
  }
  const base = history.now,
    d = draft ?? base;
  const size = designs[d.layout],
    slots = boxes(d, assets);
  const space = (l: Layer) => plane(d, l.target, slots, studio.captures);
  const active = d.placements.find((p) => p.id === d.order[slot]);
  const selected = picked(d, selection);
  const layer = d.layers.find((l) => l.id === selection[0]);
  function save(h: History) {
    if (!live.current) return;
    current.current = h;
    assets.history = h;
    setHistory(h);
    const docs = [h.now, ...h.past, ...h.future];
    const used = new Set(docs.flatMap((s) => [s.paper.image, ...s.layers.map((l) => l.image)]));
    for (const id of assets.images.keys()) if (!used.has(id)) assets.images.delete(id);
    for (const id of assets.frames.keys())
      if (id !== studio.frame?.frameVersionId && !docs.some((s) => s.frame === id)) assets.frames.delete(id);
    preview(undefined);
    setMode(undefined);
    tryRecipe(undefined);
    notify('');
  }
  function apply(next: Sheet, batch?: string) {
    if (mode) {
      preview(next);
      return;
    }
    const now = Date.now();
    if (now - undoBatch.current >= 900 && !batch?.endsWith('text')) finishBatch();
    save(commit(current.current, next, batch));
    undoBatch.current = now;
  }
  function finishBatch() {
    current.current = { ...current.current, batch: undefined };
  }
  function cancel() {
    cancelDrag.current?.();
    preview(undefined);
    setMode(undefined);
    tryRecipe(undefined);
    setSample(undefined);
    choose(undefined);
  }
  function confirm() {
    if (draft) {
      save(commit(current.current, draft));
      if (mode === 'layout') {
        setSlot(0);
        pan(home);
      }
      select([]);
    }
  }
  function undo(redo = false) {
    cancel();
    save(travel(current.current, redo));
    select([]);
    setSlot(0);
  }
  function open(name: string) {
    cancel();
    changeTool(name);
    setCompare(false);
    finishBatch();
    notify('');
  }
  function patch(part: Partial<Sheet>, batch?: string) {
    apply({ ...d, ...part }, batch);
  }
  function editPhoto(part: Partial<Placement>, batch?: string) {
    patch({ placements: d.placements.map((p) => (p === active ? { ...p, ...part } : p)) }, batch);
  }
  function color(look: Look, batch?: string) {
    editPhoto({ look }, batch);
  }
  function edit(part: Partial<Layer>, batch?: string) {
    if (!layer || (layer.locked && part.locked === undefined)) return;
    patch({ layers: d.layers.map((l) => (l === layer ? { ...l, ...part } : l)) }, batch && layer.id + batch);
  }
  function erase() {
    patch({ layers: d.layers.filter((l) => !selected.includes(l) || l.locked) });
    select([]);
  }
  function clone() {
    const next = duplicate(d, selection);
    apply(next.sheet);
    select(next.ids);
  }
  function shift(dx: number, dy: number) {
    patch(
      {
        layers: d.layers.map((l) => {
          const t = space(l);
          return !l.locked && selected.includes(l) && t ? move(l, t, { x: 0, y: 0 }, { x: dx, y: dy }, 1, 0) : l;
        }),
      },
      'nudge',
    );
  }
  function attach(l: Layer, target?: string) {
    const t = plane(d, target, slots, studio.captures);
    if (!t || l.target === target) return;
    const old = space(l);
    const scale = Math.abs((old?.sx ?? size.width) / t.sx);
    const p = old?.map(l);
    const b = target ? slots[d.order.indexOf(target)] : undefined;
    const keep = p && (!b || (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h));
    const center = t.inverse(keep ? p : { x: t.cx, y: t.cy });
    edit({ ...center, target, w: l.w * scale, h: l.h * scale, group: undefined });
  }
  function add(l: Layer, point?: Point) {
    const q = point ?? {
      x: view.x + size.width * (0.5 + ((d.layers.length % 4) * 0.025) / view.z),
      y: view.y + size.height * (0.5 + ((d.layers.length % 4) * 0.025) / view.z),
    };
    const item = {
      ...l,
      x: Math.max(0.02, Math.min(0.98, q.x / size.width)),
      y: Math.max(0.02, Math.min(0.98, q.y / size.height)),
    };
    apply({ ...current.current.now, layers: [...current.current.now.layers, item] });
    select([item.id]);
  }
  function sticker(id: string, p?: Point) {
    if (library.has(id)) {
      assets.recent = [id, ...(assets.recent ?? []).filter((v) => v !== id)].slice(0, 24);
      add(stickerLayer(id), p);
    }
  }
  function addText(text: string, face = 0, extra: Partial<ReturnType<typeof label>> = {}) {
    add(makeLayer('Chữ', { label: { ...label(text, face), ...extra }, w: 0.78, h: 0.16 }));
    focus((v) => v + 1);
  }
  async function upload(background = false) {
    try {
      const image = await pickImage(engine);
      if (!image || !live.current) return;
      const id = freshId();
      assets.images.set(id, image.bytes);
      if (background) {
        const sheet = current.current.now;
        apply({ ...sheet, paper: { ...sheet.paper, image: id, pattern: 'Ảnh cá nhân' } });
      } else add(makeLayer('Ảnh cá nhân', { image: id, w: 0.28, h: 0.28 * image.ratio }));
    } catch {
      if (live.current) notify('Không đọc được ảnh. Chọn PNG, JPG hoặc WebP dưới 10 MB và 16 MP.');
    }
  }
  function crop(index = slot) {
    if (!d.order[index]) return;
    open('Ảnh');
    select([]);
    setSlot(index);
    setMode('crop');
    preview(base);
  }
  function place(index: number, id = source, repeat = false) {
    if (id && d.placements.some((p) => p.id === id)) apply(assign(d, index, id, repeat));
    setSlot(index);
    choose(undefined);
    select([]);
  }
  function chooseLayer(l: Layer, double = false) {
    select([l.id]);
    if (tool !== 'Lớp' || double) changeTool(l.label ? 'Chữ' : l.ink ? 'Lớp' : 'Sticker');
    if (l.label && double) focus((v) => v + 1);
  }
  function sort(id: string, to: number) {
    apply(reorder(d, id, to));
  }
  function startOver() {
    apply(createSheet(studio));
    select([]);
    setSlot(0);
    pan(home);
  }
  function resetCrop() {
    editPhoto({ crop: centered });
  }
  return {
    studio,
    engine,
    assets,
    history,
    base,
    d,
    mode,
    setMode,
    tool,
    open,
    slot,
    setSlot,
    selection,
    select,
    selected,
    layer,
    active,
    size,
    slots,
    space,
    source,
    choose,
    view,
    pan,
    compare,
    setCompare,
    guides,
    guide,
    snap,
    magnet,
    notice,
    notify,
    framePicker,
    openFrames,
    screen,
    show,
    tried,
    tryRecipe,
    replace,
    replacePrevious,
    expanded,
    expand,
    focusText,
    stamp,
    brush,
    setBrush,
    sample,
    setSample,
    recent,
    setRecent,
    clipboard,
    copy,
    registerCancel,
    preview,
    apply,
    patch,
    editPhoto,
    color,
    edit,
    erase,
    clone,
    shift,
    attach,
    add,
    sticker,
    addText,
    upload,
    crop,
    place,
    chooseLayer,
    sort,
    startOver,
    resetCrop,
    undo,
    confirm,
    cancel,
    finishBatch,
    saved,
  };
}
export type Desk = ReturnType<typeof useDesk>;
