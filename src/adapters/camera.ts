import { Camera, CameraView } from 'expo-camera';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

export async function prepareCamera() {
  if (Platform.OS === 'web') {
    if (!globalThis.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera cần trình duyệt hỗ trợ và kết nối HTTPS hoặc localhost.');
    }
    if (!await CameraView.isAvailableAsync()) {
      throw new Error('Không tìm thấy camera trên thiết bị.');
    }
    try {
      const probe = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      probe.getTracks().forEach((track) => track.stop());
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        throw new Error('Quyền camera bị từ chối. Hãy kiểm tra cài đặt quyền của trình duyệt.');
      }
      if (name === 'NotFoundError') throw new Error('Không tìm thấy camera trên thiết bị.');
      if (name === 'NotReadableError' || name === 'AbortError') {
        throw new Error('Camera đang bận hoặc bị hệ điều hành chặn. Hãy đóng ứng dụng đang dùng camera rồi thử lại.');
      }
      throw new Error('Không mở được camera. Hãy kiểm tra thiết bị rồi thử lại.');
    }
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(({ kind }) => kind === 'videoinput').length > 1
      && Boolean(navigator.mediaDevices.getSupportedConstraints().facingMode);
  }
  const permission = await Camera.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Quyền camera bị từ chối. Hãy kiểm tra cài đặt quyền của thiết bị hoặc trình duyệt.');
  }

  // Native CameraView reports unavailable facing via onMountError.
  return true;
}

export async function photoThumbnail(uri: string, width: number) {
  const context = ImageManipulator.manipulate(uri);
  try {
    const image = await context.resize({ width: Math.min(width, 640) }).renderAsync();
    try {
      const thumbnail = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
      return thumbnail.uri;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
