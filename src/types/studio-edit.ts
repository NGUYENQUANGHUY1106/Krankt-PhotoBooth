export const editorFilters = {
  original: 'Gốc', warm: 'Ấm', cool: 'Lạnh', mono: 'Đen trắng', vintage: 'Cổ điển',
} as const;

export type EditorFilter = keyof typeof editorFilters;
export type PhotoEdit = { filter: EditorFilter; flip: boolean };
export const defaultPhotoEdit: PhotoEdit = { filter: 'original', flip: false };
