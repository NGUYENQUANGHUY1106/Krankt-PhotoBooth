import { File } from 'expo-file-system';

export function removeTemporaryImage(uri: string) {
  try {
    if (uri.startsWith('file:')) {
      const file = new File(uri);
      if (file.exists) file.delete();
    } else if (uri.startsWith('blob:')) {
      URL.revokeObjectURL(uri);
    }
  } catch {
    // Cache cleanup is best effort when the OS already removed or locked the file.
  }
}
