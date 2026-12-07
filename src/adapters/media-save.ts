import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { Platform } from 'react-native';
import { removeTemporaryImage } from './local-image';

export async function saveImage(bytes: Uint8Array, filename: string, _mime: string) {
  if (Platform.OS === 'ios' || (Platform.OS === 'android' && Platform.Version < 29)) {
    const permission = await requestPermissionsAsync(true);
    if (!permission.granted) {
      throw new Error('Hãy cấp quyền thêm ảnh vào Thư viện trong Cài đặt.');
    }
  }

  const folder = Paths.cache.createDirectory(`export-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const file = new File(folder, filename);
  try {
    file.create();
    file.write(bytes);
    await Asset.create(file.uri);
  } finally {
    removeTemporaryImage(file.uri);
    try {
      folder.delete();
    } catch {
      // Cache can be removed by the operating system.
    }
  }
}
