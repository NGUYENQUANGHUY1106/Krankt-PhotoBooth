import { editorFilters } from '../../types/studio-edit';
import type { EditorFilter } from '../../types/studio-edit';
import { presets } from './presets';

const terms: Record<string, string> = {
  'Chân dung': 'portrait da sang min skin',
  'Hàn Quốc': 'korea korean seoul han quoc',
  'Pastel': 'soft nhe nhang',
  'Phim hoài cổ': 'film vintage retro',
  'Ảnh lấy liền': 'instant polaroid',
  'Nắng ấm': 'warm sunny sunset',
  'Tông lạnh': 'cool cold',
  'Thiên nhiên': 'nature natural',
  'Điện ảnh': 'cinematic cinema movie',
  'Y2K & Neon': 'y2k neon flash',
  'Đơn sắc': 'mono black white den trang',
  'Hai màu': 'duo duotone two tone',
};

export const groups = ['Tất cả', 'Yêu thích', 'Gần đây', ...new Set(presets.map((p) => p.group))];
function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[-& ]+/g, ' ').trim();
}
export const catalog = [
  ...Object.entries(editorFilters).map(([id, name]) => ({
    id: id as EditorFilter, name: id === 'original' ? 'Original' : name, group: 'Cơ bản',
  })),
  ...presets,
].map(({ id, name, group }) => ({
  id, name, group, keywords: normalize([id, name, group, terms[group], id === 'original' ? 'gốc' : ''].join(' ')),
}));
export const byId = new Map(catalog.map((item) => [item.id, item]));
export function findFilters(group: string, search: string, favorites: EditorFilter[], recent: EditorFilter[]) {
  const query = normalize(search);
  const choices = group === 'Gần đây' ? recent.map((id) => byId.get(id)!) :
    catalog.filter((item) => group === 'Tất cả' || group === item.group ||
      (group === 'Yêu thích' && favorites.includes(item.id)));
  return choices.filter((item) => item.keywords.includes(query));
}

export function validList(list: unknown): EditorFilter[] {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((id) => byId.has(id)))];
}

export function remember(list: EditorFilter[], id: EditorFilter) {
  return validList([id, ...list]).slice(0, 12);
}
