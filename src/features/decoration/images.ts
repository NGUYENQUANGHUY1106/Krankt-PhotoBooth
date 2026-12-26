import { Asset } from 'expo-asset';
import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { removeTemporaryImage } from '../../adapters/local-image';
import { localFonts } from '../../theme/fonts';
import { font } from '../../theme/tokens';
import { maxBytes, validateImage, withinLimits } from './imports';
import { loadRenderer } from './load';

export async function ready() {
  const renderer = await loadRenderer();
  const data = await Promise.all(
    [font.body, font.display, font.handwriting, font.semibold].map(async (name) => {
      const asset = await Asset.fromModule(localFonts[name]).downloadAsync();
      const uri = asset.localUri ?? asset.uri;
      if (Platform.OS === 'web') {
        const res = await fetch(uri);
        if (!res.ok) throw Error('Không lấy được font.');
        return new Uint8Array(await res.arrayBuffer());
      }
      return new File(uri).bytes();
    }),
  );
  const fonts: ReturnType<typeof renderer.typeface>[] = [];
  try {
    for (const bytes of data) fonts.push(renderer.typeface(bytes));
  } catch (error) {
    fonts.forEach((f) => f.dispose());
    throw error;
  }
  const scene = renderer.createRenderer(fonts);
  return {
    ...renderer,
    ...scene,
    close() {
      scene.dispose();
      fonts.forEach((f) => f.dispose());
    },
  };
}
export type Engine = Awaited<ReturnType<typeof ready>>;

export async function pickImage(engine: Engine) {
  const res = await getDocumentAsync({
    type: ['image/png', 'image/jpeg', 'image/webp'],
    base64: false,
    copyToCacheDirectory: true,
  });
  if (res.canceled) return;
  const a = res.assets[0];
  try {
    const max = maxBytes;
    if ((a.size ?? a.file?.size ?? new File(a.uri).size) > max) throw Error('Ảnh quá lớn.');
    const bytes = a.file ? new Uint8Array(await a.file.arrayBuffer()) : await new File(a.uri).bytes();
    validateImage(bytes);
    const { width, height } = engine.inspect(bytes);
    if (!withinLimits(width, height)) throw Error('Ảnh quá lớn.');
    return { bytes, ratio: height / width };
  } finally {
    removeTemporaryImage(a.uri);
  }
}
