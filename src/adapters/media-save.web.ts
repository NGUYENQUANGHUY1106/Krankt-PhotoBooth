import type { OutputMime, PreparedLocalImage } from '../types/local-image-save';

export function prepareLocalImage(bytes: Uint8Array, filename: string, mime: OutputMime): PreparedLocalImage {
  const blob = new Blob([Uint8Array.from(bytes)], { type: mime });
  const uri = URL.createObjectURL(blob);
  return {
    uri,
    async save() {
      const link = document.createElement('a');
      if (!('download' in link)) return 'view-only';
      link.href = uri;
      link.download = filename;
      document.body.appendChild(link);
      try {
        link.click();
        return 'download-requested';
      } finally {
        link.remove();
      }
    },
    open() {
      window.open(uri, '_blank', 'noopener,noreferrer');
    },
    dispose() {
      // The browser may read the URL after the click task returns.
      setTimeout(() => URL.revokeObjectURL(uri), 1000);
    },
  };
}

export async function saveImage(bytes: Uint8Array, filename: string, mime: OutputMime) {
  const file = prepareLocalImage(bytes, filename, mime);
  try {
    if (await file.save() === 'view-only') file.open?.();
  } finally {
    file.dispose();
  }
}
