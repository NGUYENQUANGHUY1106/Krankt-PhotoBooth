import type { BoothId } from '../features/filters/presets';

export const editorFilters = {
  original: 'Gốc', warm: 'Ấm', cool: 'Lạnh', mono: 'Đen trắng', vintage: 'Cổ điển',
} as const;

export type EditorFilter = keyof typeof editorFilters | BoothId;
export type ColorEdit = { filter: EditorFilter; amount?: number };
export type PhotoEdit = ColorEdit & { flip: boolean };
export const defaultPhotoEdit: PhotoEdit = { filter: 'original', flip: false };
