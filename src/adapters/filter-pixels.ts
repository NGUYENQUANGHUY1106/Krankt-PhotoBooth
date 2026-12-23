import { AlphaType, ColorType, ImageFormat, Skia } from '@shopify/react-native-skia';
import type { SkImage } from '@shopify/react-native-skia';
import { applyColor } from '../features/filters/engine';
import type { ColorEdit } from '../types/studio-edit';
import { decodeOriginal, drawPhoto, makeSurface } from './render-skia';

// Work only on the destination tile, at the requested render resolution.
export function readTile(image: SkImage, width: number, height: number, flip: boolean) {
  const surface = makeSurface(width, height);
  const paint = Skia.Paint();
  try {
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('transparent'));
    drawPhoto(canvas, paint, image, { x: 0, y: 0, width, height }, flip);
    surface.flush();
    const tile = surface.makeImageSnapshot();
    try {
      const info = { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul };
      const pixels = tile.readPixels(0, 0, info);
      if (!(pixels instanceof Uint8Array) || pixels.length !== width * height * 4) throw new Error('Không đọc được màu ảnh.');
      return { info, pixels };
    } finally {
      tile.dispose();
    }
  } finally {
    paint.dispose();
    surface.dispose();
  }
}

export function colorTile({ info, pixels }: ReturnType<typeof readTile>, edit: ColorEdit) {
  applyColor(pixels, edit);
  const data = Skia.Data.fromBytes(pixels);
  try {
    const image = Skia.Image.MakeImage(info, data, 4 * info.width);
    if (!image) throw new Error('Không áp dụng được màu.');
    return image;
  } finally {
    data.dispose();
  }
}

export async function prepareTile(uri: string, maxSide: number, square = false, flip = false) {
  const image = await decodeOriginal(uri);
  try {
    const scale = Math.min(1, maxSide / Math.max(image.width(), image.height()));
    const width = square ? maxSide : Math.max(1, Math.round(image.width() * scale));
    const height = square ? maxSide : Math.max(1, Math.round(image.height() * scale));
    return readTile(image, width, height, flip);
  } finally {
    image.dispose();
  }
}

export function tilePreview(tile: ReturnType<typeof readTile>, edit: ColorEdit) {
  const image = colorTile({ ...tile, pixels: tile.pixels.slice() }, edit);
  try {
    return 'data:image/jpeg;base64,' + image.encodeToBase64(ImageFormat.JPEG, 90);
  } finally {
    image.dispose();
  }
}
