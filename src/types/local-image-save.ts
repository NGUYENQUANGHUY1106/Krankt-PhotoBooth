export type LocalSaveResult = 'saved' | 'download-requested' | 'view-only';
export type OutputMime = 'image/png' | 'image/jpeg';

export type PreparedLocalImage = {
  save(signal?: AbortSignal): Promise<LocalSaveResult>;
  open?: () => void;
  dispose(): void;
};

export class PhotoPermissionError extends Error {}
