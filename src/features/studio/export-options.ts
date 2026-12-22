import type { Format } from '../../adapters/render-skia';
import type { StudioRenderInput } from '../../adapters/studio-renderer';
import type { SlotPhoto } from '../../stores/studio-session';

export function exportFilename(format: Format, now = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0');
  const date = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('');
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join('');
  return `krankt-photobooth-${date}-${time}.${format}`;
}

export function lowResolutionSlots(photos: StudioRenderInput['photos'], originals: readonly SlotPhoto[], scale: 1 | 0.5) {
  return photos.flatMap(({ destination }, index) => {
    const original = originals[index];
    return original && (original.width < destination.width * scale || original.height < destination.height * scale)
      ? [index + 1] : [];
  });
}
