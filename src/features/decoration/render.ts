import { AlphaType, ClipOp, ColorType, ImageFormat, Skia } from '@shopify/react-native-skia';
import type { SkImage, SkTypeface, SkPath } from '@shopify/react-native-skia';
import { decodeImage, decodeOriginal, makeSurface } from '../../adapters/render-skia';
import { boxes, centered, designs, plane, transform } from './document';
import type { Sheet, Resources, Box, Placement, Layer } from './document';
import { graphics } from './graphics';
import { processPhoto } from './pixels';

export type Format = 'png' | 'jpg' | 'webp';
type Source = { uri: string; width: number; height: number };
export function thumbnail(id: string, trim?: number) {
  const s = makeSurface(128, 128),
    p = Skia.Paint();
  try {
    const c = s.getCanvas();
    c.clear(Skia.Color('transparent'));
    const g = graphics(c, p);
    if (trim === undefined) g.stamp(id, 64, 64, 124, 4);
    else g.frame(trim, 128, 128);
    s.flush();
    const im = s.makeImageSnapshot();
    try {
      return 'data:image/png;base64,' + im.encodeToBase64(ImageFormat.PNG);
    } finally {
      im.dispose();
    }
  } finally {
    p.dispose();
    s.dispose();
  }
}
export function inspect(bytes: Uint8Array) {
  const i = decodeImage(bytes);
  try {
    return { width: i.width(), height: i.height() };
  } finally {
    i.dispose();
  }
}
export function typeface(bytes: Uint8Array) {
  const data = Skia.Data.fromBytes(bytes);
  try {
    const f = Skia.Typeface.MakeFreeTypeFaceFromData(data);
    if (!f) throw Error('Không thể đọc phông chữ.');
    return f;
  } finally {
    data.dispose();
  }
}
function photoTile(image: SkImage, b: Box, placement: Placement, scale: number) {
  const w = Math.max(1, Math.round(b.w * scale)),
    h = Math.max(1, Math.round(b.h * scale));
  const t = transform({ ...b, x: 0, y: 0 }, { width: image.width(), height: image.height() }, placement.crop);
  const surface = makeSurface(w, h),
    p = Skia.Paint();
  try {
    const c = surface.getCanvas();
    c.clear(Skia.Color('transparent'));
    c.scale(w / b.w, h / b.h);
    c.translate(t.cx, t.cy);
    c.rotate(t.angle, 0, 0);
    c.scale(Math.sign(t.sx), Math.sign(t.sy));
    c.drawImageRect(
      image,
      Skia.XYWHRect(0, 0, image.width(), image.height()),
      Skia.XYWHRect(-t.fx * Math.abs(t.sx), -t.fy * Math.abs(t.sy), Math.abs(t.sx), Math.abs(t.sy)),
      p,
    );
    surface.flush();
    const snap = surface.makeImageSnapshot();
    if (placement.look.filter === 'original' && !Object.values(placement.look.tune).some(Boolean)) return snap;
    const info = { width: w, height: h, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul };
    try {
      const pixels = snap.readPixels(0, 0, info);
      if (!(pixels instanceof Uint8Array) || pixels.length !== w * h * 4) throw Error('Không đọc được ô.');
      processPhoto(pixels, w, h, placement.look, placement.id.charCodeAt(0) * 103, scale);
      const data = Skia.Data.fromBytes(pixels);
      try {
        const result = Skia.Image.MakeImage(info, data, w * 4);
        if (!result) throw Error('Không dựng được ô.');
        return result;
      } finally {
        data.dispose();
      }
    } finally {
      snap.dispose();
    }
  } finally {
    p.dispose();
    surface.dispose();
  }
}
export function createRenderer(fonts: SkTypeface[]) {
  const cache = new Map<string, SkImage>();
  // Large captures must not evict the processed tiles during a layer drag.
  let source: { id: number; image: SkImage } | undefined;
  const paths = new Map<string, SkPath>();
  const sourceIds = new WeakMap<Source, number>();
  let nextSource = 0;
  let disposed = false;
  function put(key: string, image: SkImage) {
    const old = cache.get(key);
    if (old) {
      image.dispose();
      return old;
    }
    cache.set(key, image);
    let count = 0;
    for (const v of cache.values()) count += v.width() * v.height();
    while (cache.size > 1 && (cache.size > 20 || count > 12000000)) {
      const [k, i] = cache.entries().next().value!;
      count -= i.width() * i.height();
      i.dispose();
      cache.delete(k);
    }
    return image;
  }
  function check(signal?: AbortSignal) {
    if (disposed || signal?.aborted) throw Error('Đã hủy.');
  }
  async function tile(b: Box, p: Placement, src: Source, scale: number, signal?: AbortSignal) {
    if (!sourceIds.has(src)) sourceIds.set(src, ++nextSource);
    const key = JSON.stringify([sourceIds.get(src), p, b.w, b.h, scale]);
    if (cache.has(key)) return cache.get(key)!;
    const id = sourceIds.get(src)!;
    if (source?.id !== id) {
      const decoded = await decodeOriginal(src.uri);
      if (disposed || signal?.aborted) {
        decoded.dispose();
        throw Error('Đã hủy.');
      }
      source?.image.dispose();
      source = { id, image: decoded };
    }
    return put(key, photoTile(source.image, b, p, scale));
  }
  function layerIcon(l: Layer, assets: Resources) {
    const s = makeSurface(88, 88);
    const paint = Skia.Paint();
    let image: SkImage | undefined;
    try {
      const canvas = s.getCanvas();
      canvas.clear(Skia.Color('transparent'));
      const t = transform({ x: 0, y: 0, w: 88, h: 88 }, { width: 88, height: 88 }, centered);
      const scale = 0.85 / Math.max(l.w, l.h);
      if (l.image) {
        const bytes = assets.images.get(l.image);
        if (!bytes) return;
        image = decodeImage(bytes);
      }
      graphics(canvas, paint, paths).draw(
        { ...l, x: 0.5, y: 0.5, angle: 0, hidden: false, opacity: 100, w: l.w * scale, h: l.h * scale },
        t,
        fonts,
        image,
      );
      s.flush();
      const bitmap = s.makeImageSnapshot();
      try {
        return 'data:image/png;base64,' + bitmap.encodeToBase64(ImageFormat.PNG);
      } finally {
        bitmap.dispose();
      }
    } finally {
      image?.dispose();
      paint.dispose();
      s.dispose();
    }
  }
  async function render(
    d: Sheet,
    sources: readonly Source[],
    assets: Resources,
    options: {
      scale?: number;
      format?: Format;
      slot?: number;
      signal?: AbortSignal;
      sample?: { x: number; y: number };
    } = {},
  ) {
    const { scale = 1, slot, format, signal } = options;
    check(signal);
    const slots = boxes(d, assets),
      design = designs[d.layout],
      single = slot === undefined ? undefined : slots[slot];
    if (format && (slot === undefined ? d.order.some((id) => !id) : !d.order[slot]))
      throw Error('Hãy điền các ô còn trống.');
    const width = Math.max(1, Math.round((single?.w ?? design.width) * scale)),
      height = Math.max(1, Math.round((single?.h ?? design.height) * scale));
    const surface = makeSurface(width, height),
      paint = Skia.Paint();
    const c = surface.getCanvas(),
      g = graphics(c, paint, paths);
    function asset(id: string) {
      const bytes = assets.images.get(id);
      if (!bytes) throw Error('Không tìm thấy ảnh đã nhập.');
      return cache.get(id) ?? put(id, decodeImage(bytes));
    }
    function layers(target?: string) {
      const t = plane(d, target, slots, sources);
      if (t)
        for (const l of d.layers)
          if (!l.hidden && l.target === target) g.draw(l, t, fonts, l.image ? asset(l.image) : undefined);
    }
    try {
      c.clear(Skia.Color(format === 'jpg' ? d.paper.color : 'transparent'));
      c.scale(width / (single?.w ?? design.width), height / (single?.h ?? design.height));
      if (single) c.translate(-single.x, -single.y);
      else if (d.frame) c.clear(Skia.Color(assets.frames.get(d.frame)!.backgroundColor));
      else g.paper(d, d.paper.image ? asset(d.paper.image) : undefined);
      for (const [i, b] of slots.entries()) {
        if (single && i !== slot) continue;
        const placement = d.placements.find((p) => p.id === d.order[i]);
        if (!placement) {
          g.rect(b.x, b.y, b.w, b.h, d.round, '#EAE3D5');
          continue;
        }
        const image = await tile(b, placement, sources[placement.source], scale, signal);
        check(signal);
        const r = Skia.XYWHRect(b.x, b.y, b.w, b.h),
          corner = d.frame || single ? 0 : d.round;
        c.save();
        c.clipRRect(Skia.RRectXY(r, corner, corner), ClipOp.Intersect, true);
        c.drawImageRect(image, Skia.XYWHRect(0, 0, image.width(), image.height()), r, g.brush('#FFFFFF'));
        layers(placement.id);
        c.restore();
        if (!single && !d.frame && d.border) g.rect(b.x, b.y, b.w, b.h, corner, d.edge, d.border);
      }
      if (!single) {
        if (d.frame) {
          let image = cache.get(d.frame);
          if (!image) {
            const bytes = assets.frames.get(d.frame)!.overlayBytes();
            if (bytes) image = put(d.frame, decodeImage(bytes));
          }
          if (image)
            c.drawImageRect(
              image,
              Skia.XYWHRect(0, 0, image.width(), image.height()),
              Skia.XYWHRect(0, 0, design.width, design.height),
              g.brush('#ffffff'),
            );
        }
        if (d.trim !== undefined) g.frame(d.trim, design.width, design.height);
        layers();
      }
      check(signal);
      surface.flush();
      const snap = surface.makeImageSnapshot();
      try {
        if (options.sample) {
          const rgba = snap.readPixels(Math.floor(options.sample.x * scale), Math.floor(options.sample.y * scale), {
            width: 1,
            height: 1,
            colorType: ColorType.RGBA_8888,
            alphaType: AlphaType.Unpremul,
          });
          if (!rgba) throw Error('Chọn điểm bên trong giấy.');
          return (
            '#' +
            Array.from(rgba.slice(0, 3))
              .map((v) => v.toString(16).padStart(2, '0'))
              .join('')
          );
        }
        if (!format) return 'data:image/png;base64,' + snap.encodeToBase64(ImageFormat.PNG);
        const bytes = snap.encodeToBytes(
          format === 'png' ? ImageFormat.PNG : format === 'jpg' ? ImageFormat.JPEG : ImageFormat.WEBP,
          95,
        );
        const is = (s: string, offset = 0) => [...s].every((v, i) => bytes[i + offset] === v.charCodeAt(0));
        const mime: import('../../types/local-image-save').OutputMime | null =
          bytes[0] === 137 && is('PNG', 1)
            ? 'image/png'
            : bytes[0] === 255 && bytes[1] === 216 && bytes.at(-1) === 217 && bytes.at(-2) === 255
              ? 'image/jpeg'
              : is('RIFF') && is('WEBP', 8)
                ? 'image/webp'
                : null;
        const info = inspect(bytes);
        if (
          info.width !== width ||
          info.height !== height ||
          mime !== (format === 'jpg' ? 'image/jpeg' : 'image/' + format)
        )
          throw Error('Không mã hóa được định dạng này. Chọn PNG.');
        return { bytes, width, height, mime };
      } finally {
        snap.dispose();
      }
    } finally {
      surface.dispose();
      paint.dispose();
    }
  }
  return {
    render,
    layerIcon,
    dispose() {
      disposed = true;
      source?.image.dispose();
      source = undefined;
      cache.forEach((i) => i.dispose());
      cache.clear();
      paths.forEach((p) => p.dispose());
      paths.clear();
    },
  };
}
