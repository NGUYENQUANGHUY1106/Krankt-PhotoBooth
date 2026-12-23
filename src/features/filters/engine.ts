import type { ColorEdit, EditorFilter } from '../../types/studio-edit';
import { presets } from './presets';

export const matrices: Record<string, number[] | null> = {
  original: null,
  warm: [1.08, 0, 0, 0, 0.015, 0, 1.02, 0, 0, 0, 0, 0, 0.88, 0, 0, 0, 0, 0, 1, 0],
  cool: [0.89, 0, 0, 0, 0, 0, 1.02, 0, 0, 0, 0, 0, 1.12, 0, 0.015, 0, 0, 0, 1, 0],
  mono: [
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0, 0, 0, 1, 0,
],
  vintage: [0.8, 0.23, 0.04, 0, 0.045, 0.1, 0.84, 0.05, 0, 0.015, 0.07, 0.19, 0.69, 0, 0, 0, 0, 0, 1, 0],
};

// Booth144 sRGB equations. Each table has 17³ RGB triplets, red varying fastest.
export const size = 17;
const cache = new Map<EditorFilter, Float32Array>();
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function intensity({ filter, amount = 1 }: ColorEdit) {
  if (!Number.isFinite(amount)) throw new RangeError('Cường độ không hợp lệ.');
  return filter === 'original' ? 0 : clamp(amount);
}

export function table(id: EditorFilter) {
  const hit = cache.get(id);
  if (hit) return hit;
  const preset = presets.find((p) => p.id === id);
  const matrix = Object.hasOwn(matrices, id) ? matrices[id] : null;
  if (!preset && !matrix) throw new RangeError('Không tìm thấy bộ lọc.');
  const data = new Float32Array(size ** 3 * 3);
  const [light, contrast, sat, fade, ...tones] = preset?.params ?? [0, 100, 100, 0];
  const ends = tones.length === 2 ? tones.map((hex) => {
    if (typeof hex !== 'string' || !/^[0-9a-f]{6}$/i.test(hex)) throw new Error('Mã màu không hợp lệ.');
    return hex.match(/../g)!.map((v) => parseInt(v, 16) / 255);
  }) : null;
  let i = 0;
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) {
    const rgb = [r / 16, g / 16, b / 16];
    const y = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    const lum = clamp(y + 4 * y * (1 - y) * (light / 100 + (contrast / 100 - 1) * (y - 0.5)));
    const w = lum * lum * (3 - 2 * lum);
    for (let c = 0; c < 3; c++) {
      if (matrix) {
        const k = 5 * c;
        data[i++] = clamp(matrix[k] * rgb[0] + matrix[k + 1] * rgb[1] + matrix[k + 2] * rgb[2] + matrix[k + 4]);
      } else if (ends) {
        data[i++] = ends[0][c] * (1 - lum) + ends[1][c] * lum;
      } else {
        const base = lum + (rgb[c] - y) * sat / 100;
        const tint = (Number(tones[c]) * (1 - w) + Number(tones[c + 3]) * w) / 255;
        data[i++] = clamp(fade / 100 + base * (1 - 1.22 * fade / 100) + tint * (0.6 + 1.6 * lum * (1 - lum)));
      }
    }
  }
  if (!data.every(Number.isFinite)) throw new Error('Bảng màu không hợp lệ.');
  if (cache.size >= 24) cache.delete(cache.keys().next().value!);
  cache.set(id, data);
  return data;
}

export function applyColor(buf: Uint8Array | Uint8ClampedArray, edit: ColorEdit) {
  const a = intensity(edit);
  if (!a) return;
  const t = table(edit.filter);
  const scale = 16 / 255;
  for (let i = 0; i < buf.length; i += 4) {
    const r = buf[i] * scale, g = buf[i + 1] * scale, b = buf[i + 2] * scale;
    const R = Math.min(15, r | 0), G = Math.min(15, g | 0), B = Math.min(15, b | 0);
    const x = r - R, y = g - G, z = b - B, k = 3 * (R + 17 * G + 289 * B);
    for (let c = 0; c < 3; c++) {
      const j = k + c, h = j + 867;
      const lo = ((1-x)*t[j] + x*t[j+3])*(1-y) + ((1-x)*t[j+51] + x*t[j+54])*y;
      const hi = ((1-x)*t[h] + x*t[h+3])*(1-y) + ((1-x)*t[h+51] + x*t[h+54])*y;
      buf[i+c] = Math.round(buf[i+c]*(1-a) + 255*a*(lo*(1-z) + hi*z));
    }
  }
}
