import { ClipOp, ImageFormat, Skia } from '@shopify/react-native-skia';
import type { SkImage } from '@shopify/react-native-skia';
import { composition, cover } from '../features/prototype/layout';
import type { Layout, Rect } from '../features/prototype/layout';

export type Format = 'png' | 'jpg';
type RenderOptions = { original?: string; layout: Layout; flip: boolean; mono: boolean };

const monoMatrix = [
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0, 0, 0, 1, 0,
];
const palette = ['#B93C50', '#186AA3', '#EAC64B', '#378054', '#8145A6', '#E58A45'];
const toRect = ({ x, y, width, height }: Rect) => Skia.XYWHRect(x, y, width, height);

function makeSurface(width: number, height: number) {
  // CPU surfaces let fixtures, overlays and exports share pixels without separate WebGL contexts.
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('Không đủ tài nguyên để tạo canvas Skia.');
  return surface;
}

function fixture(index: number) {
  const surface = makeSurface(1000, 760);
  const paint = Skia.Paint();
  try {
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color(palette[index]));
    paint.setColor(Skia.Color('#FAFAFA'));
    canvas.drawRect(Skia.XYWHRect(240, 160, 170, 440), paint);
    paint.setColor(Skia.Color('#182636'));
    canvas.drawRect(Skia.XYWHRect(590, 160, 170, 440), paint);
    surface.flush();
    return snapshotPng(surface);
  } finally {
    paint.dispose();
    surface.dispose();
  }
}

function overlay(width: number, height: number) {
  const surface = makeSurface(width / 4, height / 4);
  const paint = Skia.Paint();
  try {
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('transparent'));
    paint.setColor(Skia.Color('#65485B'));
    canvas.drawRect(Skia.XYWHRect(24, height / 4 - 32, width / 4 - 48, 8), paint);
    surface.flush();
    return snapshotPng(surface);
  } finally {
    paint.dispose();
    surface.dispose();
  }
}

function snapshotPng(surface: ReturnType<typeof makeSurface>) {
  const snapshot = surface.makeImageSnapshot();
  try {
    return decode(snapshot.encodeToBytes(ImageFormat.PNG, 100));
  } finally {
    snapshot.dispose();
  }
}

function decode(bytes: Uint8Array) {
  const data = Skia.Data.fromBytes(bytes);
  try {
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) throw new Error('Không thể giải mã ảnh.');
    return image;
  } finally {
    data.dispose();
  }
}

async function render<T>(
  { original, layout, flip, mono }: RenderOptions,
  scale: number,
  consume: (image: SkImage) => T,
) {
  const { width, height, slots } = composition(layout);
  const surface = makeSurface(width * scale, height * scale);
  const paint = Skia.Paint();
  let source: SkImage | undefined;
  try {
    if (original) {
      const data = await Skia.Data.fromURI(original);
      try {
        source = Skia.Image.MakeImageFromEncoded(data) ?? undefined;
        if (!source) throw new Error('Không thể giải mã ảnh đã chụp.');
      } finally {
        data.dispose();
      }
    }
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('#F8F5F0'));
    canvas.scale(scale, scale);
    const filter = mono ? Skia.ColorFilter.MakeMatrix(monoMatrix) : null;
    try {
      paint.setColorFilter(filter);
      slots.forEach((slot, index) => {
        const image = source ?? fixture(index);
        try {
          canvas.save();
          canvas.clipRect(toRect(slot), ClipOp.Intersect, false);
          if (flip) {
            canvas.translate(2 * slot.x + slot.width, 0);
            canvas.scale(-1, 1);
          }
          canvas.drawImageRect(
            image, toRect(cover(image.width(), image.height(), slot)), toRect(slot), paint,
          );
        } finally {
          canvas.restore();
          if (!source) image.dispose();
        }
      });
    } finally {
      paint.setColorFilter(null);
      filter?.dispose();
    }
    const frame = overlay(width, height);
    try {
      canvas.drawImageRect(
        frame, Skia.XYWHRect(0, 0, frame.width(), frame.height()),
        Skia.XYWHRect(0, 0, width, height), paint,
      );
    } finally {
      frame.dispose();
    }
    surface.flush();
    const image = surface.makeImageSnapshot();
    try {
      return consume(image);
    } finally {
      image.dispose();
    }
  } finally {
    source?.dispose();
    paint.dispose();
    surface.dispose();
  }
}

export async function renderPreview(options: RenderOptions) {
  return render(options, 0.25, (image) => `data:image/png;base64,${image.encodeToBase64(ImageFormat.PNG, 100)}`);
}

export async function renderExport(options: RenderOptions, format: Format) {
  return render(options, 1, (image) => {
    const bytes = image.encodeToBytes(format === 'png' ? ImageFormat.PNG : ImageFormat.JPEG, 92);
    const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      && bytes.at(-2) === 255 && bytes.at(-1) === 217;
    if (format === 'png' ? !png : !jpeg) throw new Error('Định dạng ảnh xuất không hợp lệ.');
    const decoded = decode(bytes);
    try {
      const { width, height } = composition(options.layout);
      if (decoded.width() !== width || decoded.height() !== height) {
        throw new Error('Kích thước ảnh xuất không đúng.');
      }
      return { bytes, width, height, mime: format === 'png' ? 'image/png' : 'image/jpeg' };
    } finally {
      decoded.dispose();
    }
  });
}
