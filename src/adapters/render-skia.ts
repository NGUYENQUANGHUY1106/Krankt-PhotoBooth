import { ClipOp, ImageFormat, Skia } from '@shopify/react-native-skia';
import type { SkCanvas, SkImage, SkPaint } from '@shopify/react-native-skia';
import { cover } from './render-geometry';
import type { Rect } from './render-geometry';

export type Format = 'png' | 'jpg';
export const monoMatrix = [
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0, 0, 0, 1, 0,
];

export function makeSurface(width: number, height: number) {
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('Không đủ tài nguyên để tạo canvas Skia.');
  return surface;
}

export function decodeImage(bytes: Uint8Array) {
  const data = Skia.Data.fromBytes(bytes);
  try {
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) throw new Error('Không thể giải mã ảnh.');
    return image;
  } finally {
    data.dispose();
  }
}

export async function decodeOriginal(uri: string) {
  const data = await Skia.Data.fromURI(uri);
  try {
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) throw new Error('Không thể giải mã ảnh đã chụp.');
    return image;
  } finally {
    data.dispose();
  }
}

const toRect = ({ x, y, width, height }: Rect) => Skia.XYWHRect(x, y, width, height);

export function drawPhoto(canvas: SkCanvas, paint: SkPaint, image: SkImage, slot: Rect, flip: boolean) {
  canvas.save();
  try {
    canvas.clipRect(toRect(slot), ClipOp.Intersect, false);
    if (flip) {
      canvas.translate(2 * slot.x + slot.width, 0);
      canvas.scale(-1, 1);
    }
    canvas.drawImageRect(image, toRect(cover(image.width(), image.height(), slot)), toRect(slot), paint);
  } finally {
    canvas.restore();
  }
}

export function encodeOutput(image: SkImage, width: number, height: number, format: Format) {
  const bytes = image.encodeToBytes(format === 'png' ? ImageFormat.PNG : ImageFormat.JPEG, 92);
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 && bytes.at(-2) === 255 && bytes.at(-1) === 217;
  if (format === 'png' ? !png : !jpeg) throw new Error('Định dạng ảnh xuất không hợp lệ.');
  const decoded = decodeImage(bytes);
  try {
    if (decoded.width() !== width || decoded.height() !== height) throw new Error('Kích thước ảnh xuất không đúng.');
    return { bytes, width, height, mime: format === 'png' ? 'image/png' as const : 'image/jpeg' as const };
  } finally {
    decoded.dispose();
  }
}
