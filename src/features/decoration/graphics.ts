import { BlendMode, PaintStyle, Skia, StrokeCap, StrokeJoin, TileMode } from '@shopify/react-native-skia';
import type { SkCanvas, SkImage, SkPaint, SkTypeface, SkPath } from '@shopify/react-native-skia';
import { bounds, designs } from './document';
import type { Layer, Point, Sheet, Space } from './document';
import { faces, trims } from './styles';
import { library, stickers } from './stickers';
import { noise } from './pixels';

export function graphics(c: SkCanvas, paint: SkPaint, paths?: Map<string, SkPath>) {
  function brush(color: string, line = 0) {
    paint.setColor(Skia.Color(color));
    paint.setAntiAlias(true);
    paint.setStyle(line ? PaintStyle.Stroke : PaintStyle.Fill);
    paint.setStrokeWidth(line);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    return paint;
  }
  function path(d: string, color: string, line = 0, cache = false) {
    const map = cache ? paths : undefined;
    const shape = map?.get(d) ?? Skia.Path.MakeFromSVGString(d);
    if (!shape) throw Error('Đường vẽ không hợp lệ.');
    if (map && !map.has(d)) {
      if (map.size >= 480) {
        const [first, item] = map.entries().next().value!;
        item.dispose();
        map.delete(first);
      }
      map.set(d, shape);
    }
    try {
      c.drawPath(shape, brush(color, line));
    } finally {
      if (!map) shape.dispose();
    }
  }
  function rect(x: number, y: number, w: number, h: number, r: number, color: string, line = 0) {
    c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y, w, h), r, r), brush(color, line));
  }
  function stamp(id: string, x: number, y: number, w: number, outline = 0, tint?: string, shade = false) {
    const art = library.get(id);
    if (!art) throw Error('Thiếu sticker.');
    c.save();
    c.translate(x - w / 2, y - w / 2);
    c.scale(w / 100, w / 100);
    try {
      if (outline || shade)
        for (const s of art.parts) path(s.d, shade ? '#503450' : '#FFFFFF', (s.weight ?? 0) + outline, true);
      for (const s of art.parts) {
        if (s.fill) path(s.d, shade ? '#503450' : s.fill, 0, true);
        if (s.line) path(s.d, shade ? '#503450' : art.recolor && tint ? tint : s.line, s.weight, true);
      }
    } finally {
      c.restore();
    }
  }
  function caption(layer: Layer, w: number, fonts: SkTypeface[]) {
    const t = layer.label!,
      size = (t.size * w) / 78;
    const f = Skia.Font(fonts[faces[t.face]], size),
      fallback = Skia.Font(fonts[0], size);
    try {
      const gap = (t.tracking * size) / 30,
        leading = size * t.leading,
        pad = (t.pad * size) / 30;
      const rows = [{ width: 0, chars: [] as { ch: string; advance: number; alt: boolean }[] }];
      for (const ch of t.text.normalize('NFC')) {
        if (ch === '\n') {
          rows.push({ width: 0, chars: [] });
          continue;
        }
        const alt = !f.getGlyphIDs(ch)[0],
          font = alt ? fallback : f;
        if (!font.getGlyphIDs(ch)[0]) throw Error('Font chưa có ký tự này. Hãy đổi ký tự.');
        const advance = (t.face === 5 ? size * 0.93 : font.getGlyphWidths(font.getGlyphIDs(ch))[0]) + gap;
        let row = rows[rows.length - 1];
        if (row.width + advance > w && row.chars.length) {
          row = { width: 0, chars: [] };
          rows.push(row);
        }
        row.chars.push({ ch, advance, alt });
        row.width += advance;
      }
      const height = leading * rows.length + size * 0.38;
      const width = Math.max(size, ...rows.map((row) => row.width));
      if (t.bg) {
        rect(-width / 2 - pad, -height / 2 - pad, width + 2 * pad, height + 2 * pad, (t.round * size) / 40, t.bg);
        if (t.bubble) path(`M0 ${height / 2}l${size} 0l-${size} ${size}Z`, t.bg);
      }
      brush(layer.color);
      rows.forEach((row, i) => {
        let x = t.align === 0 ? -width / 2 : t.align === 1 ? -row.width / 2 : width / 2 - row.width;
        const y = (i - (rows.length - 1) / 2) * leading + size * 0.34;
        row.chars.forEach(({ ch, alt, advance }) => {
          if (layer.outline) c.drawText(ch, x, y, brush('#FFFFFF', (layer.outline * size) / 30), alt ? fallback : f);
          c.drawText(ch, x, y, brush(layer.color), alt ? fallback : f);
          x += advance;
        });
      });
    } finally {
      f.dispose();
      fallback.dispose();
    }
  }
  function stroke(layer: Layer, w: number) {
    const ink = layer.ink!;
    const line = (points: Point[], width: number, pen: string) => {
      const pts = points.map((q) => ({ x: q.x * w, y: q.y * w }));
      const start = pts[0],
        end = pts[pts.length - 1],
        dx = end.x - start.x,
        dy = end.y - start.y;
      const thick = width * w,
        col = layer.color;
      const xy = (q: Point) => q.x + ' ' + q.y;
      const m = 'M' + xy(start),
        seg = m + 'L' + xy(end);
      if (pen.startsWith('Rải')) {
        let prev: Point | undefined;
        for (const q of pts)
          if (!prev || Math.hypot(q.x - prev.x, q.y - prev.y) > thick * 3) {
            stamp(
              stickers.find((s) => s.name === (pen === 'Rải tim' ? 'Trái tim đôi' : 'Ngôi sao may mắn'))!.id,
              q.x,
              q.y,
              thick * 5,
            );
            prev = q;
          }
        return;
      }
      if (pen === 'Chữ nhật' || pen === 'Hình tròn') {
        rect(
          Math.min(start.x, end.x),
          Math.min(start.y, end.y),
          Math.abs(dx),
          Math.abs(dy),
          pen === 'Chữ nhật' ? 0 : w,
          col,
          thick,
        );
        return;
      }
      if (pen === 'Trái tim') {
        const x = start.x + dx / 2,
          y = start.y;
        path(
          `M${x} ${end.y}C${x - dx} ${y} ${x - 0.2 * dx} ${y} ${x} ${y + 0.32 * dy}C${x + 0.2 * dx} ${y} ${x + dx} ${y} ${x} ${end.y}Z`,
          col,
          thick,
        );
        return;
      }
      if (pen === 'Đường thẳng' || pen === 'Mũi tên') {
        path(seg, col, thick);
        if (pen === 'Mũi tên') {
          c.save();
          c.translate(end.x, end.y);
          c.rotate((Math.atan2(dy, dx) * 180) / Math.PI, 0, 0);
          c.scale(thick, thick);
          path('M0 0L-4 -2L-4 2Z', col);
          c.restore();
        }
        return;
      }
      let d = m;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i];
        d += 'Q' + xy(a) + ' ' + (a.x + b.x) / 2 + ' ' + (a.y + b.y) / 2;
      }
      d += 'L' + xy(end);
      const dash = pen === 'Nét đứt' ? Skia.PathEffect.MakeDash([thick * 2, thick * 2], 0) : null;
      paint.setPathEffect(dash);
      if (pen === 'Tẩy') paint.setBlendMode(BlendMode.Clear);
      try {
        if (pts.length === 1) c.drawCircle(start.x, start.y, thick / 2, brush(col));
        else path(d, col, thick);
        if (pen === 'Neon') path(d, '#FFFFFF', thick * 0.42);
      } finally {
        paint.setBlendMode(BlendMode.SrcOver);
        paint.setPathEffect(null);
        dash?.dispose();
      }
    };
    line(ink.points, ink.thickness, ink.pen);
    for (const e of ink.erasures) line(e.points, e.width, 'Tẩy');
  }
  function draw(l: Layer, t: Space, fonts: SkTypeface[], image?: SkImage) {
    if (l.hidden) return;
    const { x, y, w, h, angle } = bounds(l, t);
    c.save();
    c.translate(x, y);
    c.rotate(angle, 0, 0);
    c.scale((l.flipX ? -1 : 1) * Math.sign(t.sx), (l.flipY ? -1 : 1) * Math.sign(t.sy));
    const alpha = Skia.Paint();
    try {
      const content = () => {
        if (l.sticker) stamp(l.sticker!, 0, 0, w, l.outline, l.color);
        else if (l.label) caption(l, w, fonts);
        else if (l.ink) stroke(l, w);
        else if (image) {
          if (l.outline) rect(-w / 2, -h / 2, w, h, 3, '#ffffff', (l.outline * w) / 50);
          c.drawImageRect(
            image,
            Skia.XYWHRect(0, 0, image.width(), image.height()),
            Skia.XYWHRect(-w / 2, -h / 2, w, h),
            brush('#FFFFFF'),
          );
        } else throw Error('Thiếu dữ liệu lớp.');
      };
      if (l.shadow) {
        c.save();
        c.translate(w * 0.023, w * 0.036);
        alpha.setAlphaf((0.26 * l.opacity) / 100);
        c.saveLayer(alpha);
        if (l.sticker) stamp(l.sticker, 0, 0, w, l.outline, l.color, true);
        else content();
        c.restore();
        c.restore();
      }
      const isolate = !!l.ink || l.opacity !== 100;
      if (isolate) {
        alpha.setAlphaf(l.opacity / 100);
        c.saveLayer(alpha);
      }
      content();
      if (isolate) c.restore();
    } finally {
      alpha.dispose();
      c.restore();
    }
  }
  function paper(d: Sheet, photo?: SkImage) {
    const { width: w, height: h } = designs[d.layout],
      { color, pattern, accent, size: s, direction, strength } = d.paper;
    if (pattern !== 'Trong suốt') c.clear(Skia.Color(color));
    if (photo) {
      const scale = Math.max(w / photo.width(), h / photo.height()),
        iw = photo.width() * scale,
        ih = photo.height() * scale;
      c.drawImageRect(
        photo,
        Skia.XYWHRect(0, 0, photo.width(), photo.height()),
        Skia.XYWHRect((w - iw) / 2, (h - ih) / 2, iw, ih),
        brush('#ffffff'),
      );
      return;
    }
    if (['Màu đơn', 'Trong suốt'].includes(pattern)) return;
    const mix = Skia.Paint();
    mix.setAlphaf(strength / 100);
    c.saveLayer(mix);
    try {
      if (pattern === 'Gradient') {
        const a = (direction * Math.PI) / 180,
          dx = (Math.cos(a) * w) / 2,
          dy = (Math.sin(a) * h) / 2;
        const shader = Skia.Shader.MakeLinearGradient(
          Skia.Point(w / 2 - dx, h / 2 - dy),
          Skia.Point(w / 2 + dx, h / 2 + dy),
          [Skia.Color(color), Skia.Color(accent)],
          null,
          TileMode.Clamp,
        );
        brush(color).setShader(shader);
        c.drawPaint(paint);
        paint.setShader(null);
        shader.dispose();
      } else if (pattern === 'Giấy nhám') {
        brush(accent);
        for (let i = 0; i < 4200; i++) c.drawCircle(w * noise(i, 1, 2), h * noise(i, 2, 3), s * 0.034, paint);
      } else
        for (let y = 0; y < h + s; y += s) {
          if (pattern === 'Giấy vở' || pattern === 'Kẻ sọc') {
            rect(0, y, w, pattern === 'Giấy vở' ? 2 : s * 0.38, 0, accent);
            continue;
          }
          for (let x = 0; x < w + s; x += s) {
            if (pattern === 'Caro') {
              if ((x + y) % (2 * s)) rect(x, y, s, s, 0, accent);
            } else if (pattern === 'Chấm bi') c.drawCircle(x, y, s * 0.12, brush(accent));
            else if (pattern === 'Hoa mini')
              for (let i = 0; i < 5; i++)
                c.drawCircle(
                  x + Math.cos(i * 1.257) * s * 0.12,
                  y + Math.sin(i * 1.257) * s * 0.12,
                  s * 0.085,
                  brush(accent),
                );
            else
              path(
                `M${x} ${y - s * 0.23}l${s * 0.054} ${s * 0.18}l${s * 0.15} ${s * 0.05}l-${s * 0.15} ${s * 0.05}L${x} ${y + s * 0.23}l-${s * 0.054} -${s * 0.18}l-${s * 0.15} -${s * 0.05}l${s * 0.15} -${s * 0.05}Z`,
                accent,
              );
          }
        }
    } finally {
      c.restore();
      mix.dispose();
    }
  }
  function frame(index: number, w: number, h: number) {
    const { style, color, art } = trims[index],
      s = Math.min(w, h) / 100;
    const line = (inset: number, thick: number) =>
      rect(s * inset, s * inset, w - 2 * s * inset, h - 2 * s * inset, s, color, s * thick);
    if (style === 0) line(1, 1.6);
    if (style === 1) {
      line(0.65, 0.7);
      line(2, 0.5);
    }
    if (style === 2)
      for (const x of [0, w])
        for (const y of [0, h]) {
          c.save();
          c.translate(x, y);
          c.scale(x ? -s : s, y ? -s : s);
          path('M2 20V2H20', color, 2.5);
          c.restore();
        }
    if (index < 3) return;
    if (index >= 6 && index <= 8) {
      for (const x of [0, w - 3 * s]) {
        rect(x, 0, s * 3, h, 0, color);
        for (let y = 2 * s; y < h; y += 5 * s) rect(x + s * 0.6, y, s * 1.8, s * 2, s * 0.4, '#FFFDF9');
      }
    }
    const id = stickers.find((v) => v.name === art)!.id;
    const coords =
      style === 0
        ? [
            [0.08, 0.08],
            [0.92, 0.92],
          ]
        : style === 1
          ? [
              [0.5, 0.04],
              [0.5, 0.96],
            ]
          : [
              [0.07, 0.9],
              [0.93, 0.1],
              [0.07, 0.1],
              [0.93, 0.9],
            ];
    coords.forEach(([x, y]) => stamp(id, x * w, y * h, style === 1 ? s * 10 : s * 14, 4));
  }
  return { rect, stamp, draw, paper, frame, brush };
}
