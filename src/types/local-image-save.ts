export type LocalSaveResult = 'saved' | 'download-requested' | 'view-only';
export type OutputMime = 'image/png' | 'image/jpeg' | 'image/webp';

export type PreparedLocalImage = {
  save(signal?: AbortSignal): Promise<LocalSaveResult>;
  uri?: string;
  open?: () => void;
  dispose(): void;
};

export class PhotoPermissionError extends Error {}
