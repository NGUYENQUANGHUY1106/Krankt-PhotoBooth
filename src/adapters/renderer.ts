import { ImageFormat, Skia } from '@shopify/react-native-skia';
import type { SkImage } from '@shopify/react-native-skia';
import { composition } from '../features/prototype/layout';
import type { Layout } from '../features/prototype/layout';
import { decodeImage, decodeOriginal, drawPhoto, encodeOutput, makeSurface, monoMatrix } from './render-skia';
import type { Format } from './render-skia';

export type { Format } from './render-skia';
type RenderOptions = { original?: string; layout: Layout; flip: boolean; mono: boolean };

const palette = ['#B93C50', '#186AA3', '#EAC64B', '#378054', '#8145A6', '#E58A45'];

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
    return decodeImage(snapshot.encodeToBytes(ImageFormat.PNG, 100));
  } finally {
    snapshot.dispose();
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
    if (original) source = await decodeOriginal(original);
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('#F8F5F0'));
    canvas.scale(scale, scale);
    const filter = mono ? Skia.ColorFilter.MakeMatrix(monoMatrix) : null;
    try {
      paint.setColorFilter(filter);
      slots.forEach((slot, index) => {
        const image = source ?? fixture(index);
        try {
          drawPhoto(canvas, paint, image, slot, flip);
        } finally {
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
  const { width, height } = composition(options.layout);
  return render(options, 1, (image) => encodeOutput(image, width, height, format));
}
