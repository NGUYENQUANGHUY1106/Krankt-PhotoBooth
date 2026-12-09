import { useEffect, useImperativeHandle, useRef } from 'react';
import type { StudioCameraProps } from './studio-camera-preview';

let opening = Promise.resolve();

export function StudioCameraPreview({ cameraRef, facing, onReady, onError }: StudioCameraProps) {
  const video = useRef<HTMLVideoElement>(null);
  useImperativeHandle(cameraRef, () => ({
    async take() {
      const source = video.current;
      if (!source || source.readyState < 2 || !source.videoWidth || !source.videoHeight) return undefined;
      const { videoWidth: width, videoHeight: height } = source;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) return undefined;
      context.drawImage(source, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
      return blob ? { uri: URL.createObjectURL(blob), width, height } : undefined;
    },
  }), []);
  useEffect(() => {
    let disposed = false;
    let stream: MediaStream | undefined;
    const preview = video.current;
    if (!preview) return;
    const fail = () => { if (!disposed) onError(); };
    const ready = () => {
      if (disposed || preview.readyState < 2 || !preview.videoWidth) return;
      preview.removeEventListener('loadeddata', ready);
      preview.removeEventListener('playing', ready);
      onReady();
    };
    preview.addEventListener('loadeddata', ready);
    preview.addEventListener('playing', ready);
    opening = opening.then(async () => {
        if (disposed) return;
        const result = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing === 'front' ? 'user' : { exact: 'environment' } }, audio: false,
        });
        if (disposed) {
          // Permission or hardware startup can complete after the screen has already closed.
          result.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = result;
        stream.getVideoTracks().forEach((track) => track.addEventListener('ended', fail));
        preview.srcObject = stream;
        void preview.play().catch(fail);
    }).catch(fail);
    return () => {
      disposed = true;
      preview.removeEventListener('loadeddata', ready);
      preview.removeEventListener('playing', ready);
      preview.pause();
      preview.srcObject = null;
      stream?.getTracks().forEach((track) => {
        track.removeEventListener('ended', fail);
        track.stop();
      });
    };
  }, [facing, onError, onReady]);

  return <video ref={video} aria-label="Camera trực tiếp" playsInline muted
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />;
}
