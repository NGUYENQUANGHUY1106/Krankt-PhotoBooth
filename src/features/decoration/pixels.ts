import { applyColor } from '../filters/engine';
import type { Look } from './document';
export function noise(x: number, y: number, seed: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function processPhoto(buf: Uint8Array, w: number, h: number, look: Look, seed: number, scale: number) {
  const a = (k: string) => (look.tune[k] ?? 0) / 100;
  const bright = a('Sáng'),
    contrast = a('Tương phản'),
    sat = a('Bão hòa'),
    warm = a('Nhiệt độ'),
    tint = a('Sắc độ'),
    hi = a('Vùng sáng'),
    lo = a('Vùng tối'),
    sharp = a('Độ nét');
  const grain = a('Hạt phim'),
    v = a('Tối góc'),
    leak = a('Rò sáng'),
    dust = a('Bụi phim'),
    stars = a('Lấp lánh'),
    glow = a('Glow'),
    split = a('RGB split'),
    ccd = a('CCD');
  const data = new Uint8ClampedArray(buf.buffer, buf.byteOffset, buf.byteLength);
  if (bright || contrast || sat || warm || tint || hi || lo || sharp) {
    const original = sharp ? data.slice() : data;
    for (let i = 0; i < data.length; i += 4) {
      const y = original[i] * 0.213 + original[i + 1] * 0.715 + original[i + 2] * 0.072;
      const lift = bright * 100 + hi * 95 * (y / 255) ** 2 + lo * 95 * (1 - y / 255) ** 2;
      for (let c = 0; c < 3; c++) {
        const k = i + c,
          edge =
            sharp && i >= 4 * w && i < data.length - 4 * w
              ? original[k] - (original[k - 4] + original[k + 4] + original[k - w * 4] + original[k + w * 4]) / 4
              : 0;
        data[k] =
          (original[k] - 128) * (1 + contrast) +
          128 +
          lift +
          (original[k] - y) * sat +
          edge * sharp +
          (c === 1 ? -tint : warm * (1 - c)) * 48;
      }
    }
  }
  applyColor(data, look);
  if (!(grain || v || leak || dust || stars || glow || split || ccd)) return;
  const src = split || glow ? data.slice() : data,
    step = Math.round(split * w * 0.025);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        u = x / w - 0.5,
        r = y / h - 0.5;
      const X = Math.floor(x / scale),
        Y = Math.floor(y / scale);
      const g = noise(X, Y, seed);
      const light =
        (g - 0.5) * grain * 82 -
        165 * v * (u * u + r * r) +
        (dust && noise(X >> 2, Y >> 2, seed + 1) > 0.995 ? dust * 165 : 0);
      const sun = leak * 180 * Math.max(0, 1 - 6 * ((u + 0.51) ** 2 + (r + 0.33) ** 2));
      const dx = (X % 128) - 64,
        dy = (Y % 128) - 64;
      const sparkle =
        stars && noise(X >> 7, Y >> 7, seed + 2) > 0.85
          ? stars * 255 * Math.max(0, 1 - Math.abs(dx * dy) / 26 - (dx * dx + dy * dy) / 540)
          : 0;
      for (let c = 0; c < 3; c++) {
        const offset = Math.min(w - 1, Math.max(0, x + (1 - c) * step)) - x;
        const k = i + c,
          f = src[k + offset * 4];
        const bloom = glow
          ? (src[k + Math.min(x, Math.min(w - 1 - x, 6)) * 4] + src[k - Math.min(x, Math.min(w - 1 - x, 6)) * 4]) / 2
          : 0;
        data[k] =
          f +
          light +
          sparkle +
          sun * (1 - c * 0.48) +
          glow * bloom * (1 - f / 255) +
          ccd * (Math.round(f / 22) * 22 - f + c * 8 - 7 + (Y % 4 === 0 ? -19 : 0));
      }
    }
}
