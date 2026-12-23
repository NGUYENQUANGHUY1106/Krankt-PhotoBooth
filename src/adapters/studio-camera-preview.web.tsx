import { useEffect, useImperativeHandle, useRef } from 'react';
import type { StudioCameraProps } from './studio-camera-preview';
import { startLiveFilter } from './live-filter.web';

let opening = Promise.resolve();

export function StudioCameraPreview({ cameraRef, facing, onReady, onError, color, onSample, onFilterError }: StudioCameraProps) {
  const video = useRef<HTMLVideoElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const active = useRef(color);
  useEffect(() => { active.current = color; }, [color]);
  useEffect(() => {
    if (layer.current && video.current) {
      return startLiveFilter(layer.current, video.current, () => active.current, onFilterError);
    }
  }, [onFilterError]);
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
      try {
        const sample = document.createElement('canvas');
        sample.width = 144;
        sample.height = Math.max(1, Math.round(144 * preview.videoHeight / preview.videoWidth));
        sample.getContext('2d')?.drawImage(preview, 0, 0, sample.width, sample.height);
        onSample(sample.toDataURL('image/jpeg', 0.9));
      } catch { onSample(''); }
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
      onSample('');
      preview.removeEventListener('loadeddata', ready);
      preview.removeEventListener('playing', ready);
      preview.pause();
      preview.srcObject = null;
      stream?.getTracks().forEach((track) => {
        track.removeEventListener('ended', fail);
        track.stop();
      });
    };
  }, [facing, onError, onReady, onSample]);

  return <>
    <video ref={video} aria-label="Camera trực tiếp" playsInline muted
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
    <div ref={layer} aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none',
      display: color.filter === 'original' || color.amount === 0 ? 'none' : 'block' }} />
  </>;
}
