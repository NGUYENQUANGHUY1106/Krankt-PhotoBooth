import { ImageFormat, Skia } from '@shopify/react-native-skia';
import type { SkImage } from '@shopify/react-native-skia';
import type { EditorFilter, PhotoEdit } from '../types/studio-edit';
import type { Rect } from './render-geometry';
import { decodeImage, decodeOriginal, drawPhoto, encodeOutput, makeSurface, monoMatrix } from './render-skia';
import type { Format } from './render-skia';

export type StudioRenderInput = {
  width: number;
  height: number;
  backgroundColor: string;
  photos: readonly (PhotoEdit & { uri: string; destination: Rect })[];
  overlay: Uint8Array | null;
};

const filters: Record<EditorFilter, number[] | null> = {
  original: null,
  warm: [1.08, 0, 0, 0, 0.015, 0, 1.02, 0, 0, 0, 0, 0, 0.88, 0, 0, 0, 0, 0, 1, 0],
  cool: [0.89, 0, 0, 0, 0, 0, 1.02, 0, 0, 0, 0, 0, 1.12, 0, 0.015, 0, 0, 0, 1, 0],
  mono: monoMatrix,
  vintage: [0.8, 0.23, 0.04, 0, 0.045, 0.1, 0.84, 0.05, 0, 0.015, 0.07, 0.19, 0.69, 0, 0, 0, 0, 0, 1, 0],
};

async function render<T>(input: StudioRenderInput, scale: number, consume: (image: SkImage) => T, signal?: AbortSignal) {
  const { width, height, backgroundColor, photos, overlay } = input;
  const expectedWidth = photos.length === 2 || photos.length === 6 ? 1600 : 800;
  if (width !== expectedWidth || height !== 2400 || ![2, 3, 4, 6].includes(photos.length) ||
      !/^#[0-9a-f]{6}$/i.test(backgroundColor)) throw new Error('Bố cục ảnh không hợp lệ.');
  for (const { uri, destination: slot } of photos) {
    if (!/^(file:|blob:|data:image\/)/.test(uri) || !Object.values(slot).every(Number.isFinite) ||
      slot.x < 0 || slot.y < 0 || slot.width <= 0 || slot.height <= 0 ||
      slot.x + slot.width > width + 0.001 || slot.y + slot.height > height + 0.001) {
      throw new Error('Nguồn ảnh hoặc vị trí ô ảnh không hợp lệ.');
    }
  }
  if (signal?.aborted) throw new Error('Đã hủy kết xuất.');
  const surface = makeSurface(width * scale, height * scale);
  const paint = Skia.Paint();
  try {
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color(backgroundColor));
    canvas.scale(scale, scale);
    for (const photo of photos) {
      if (signal?.aborted) throw new Error('Đã hủy kết xuất.');
      const original = await decodeOriginal(photo.uri);
      try {
        if (signal?.aborted) throw new Error('Đã hủy kết xuất.');
        const matrix = filters[photo.filter];
        const filter = matrix ? Skia.ColorFilter.MakeMatrix(matrix) : null;
        try {
          paint.setColorFilter(filter);
          drawPhoto(canvas, paint, original, photo.destination, photo.flip);
        } finally {
          paint.setColorFilter(null);
          filter?.dispose();
        }
      } finally {
        original.dispose();
      }
    }
    if (overlay) {
      const frame = decodeImage(overlay);
      try {
        if (frame.width() !== width || frame.height() !== height) throw new Error('Kích thước lớp phủ không khớp bố cục.');
        const bounds = Skia.XYWHRect(0, 0, width, height);
        canvas.drawImageRect(frame, bounds, bounds, paint);
      } finally {
        frame.dispose();
      }
    }
    surface.flush();
    const image = surface.makeImageSnapshot();
    try {
      return consume(image);
    } finally {
      image.dispose();
    }
  } finally {
    paint.dispose();
    surface.dispose();
  }
}

export function renderStudioPreview(input: StudioRenderInput, signal?: AbortSignal) {
  return render(input, 0.25, (image) => `data:image/png;base64,${image.encodeToBase64(ImageFormat.PNG, 100)}`, signal);
}

export function renderStudioExport(input: StudioRenderInput, format: Format, signal?: AbortSignal, scale: 1 | 0.5 = 1) {
  return render(input, scale, (image) => encodeOutput(image, input.width * scale, input.height * scale, format), signal);
}
