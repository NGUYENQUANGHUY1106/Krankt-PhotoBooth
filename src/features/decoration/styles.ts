import { makeLayer } from './document';
import type { Label, Sheet } from './document';
import { stickers } from './stickers';
export const colors = [
  '#FFFDF9',
  '#302635',
  '#8E2424',
  '#EB536F',
  '#FFACC5',
  '#FFC754',
  '#A6D191',
  '#234B35',
  '#88CCED',
  '#31498D',
  '#B999E6',
  '#714530',
];
export const fonts = ['Tối giản', 'Serif', 'Viết tay', 'Dễ thương', 'Retro', 'Máy đánh', 'Nhãn dán', 'Tiêu đề'];
export const faces = [0, 1, 2, 3, 1, 0, 3, 3];
export function label(text: string, face = 0): Label {
  return {
    text,
    face,
    size: 7,
    align: 1,
    tracking: face === 4 ? 2 : 0,
    leading: 1.4,
    pad: 8,
    round: face === 3 ? 32 : 5,
    bg: face === 3 ? '#FFDBEA' : face === 4 ? '#FFD566' : face === 6 ? '#FFFFFF' : '',
  };
}
export function stickerLayer(name: string, x = 0.5, y = 0.5, w = 0.24) {
  const art = stickers.find((s) => s.name === name || s.id === name);
  if (!art) throw Error('Thiếu mẫu ' + name);
  return makeLayer(art.name, { sticker: art.id, x, y, w, h: w, outline: 4 });
}
export const patterns = [
  'Màu đơn',
  'Gradient',
  'Caro',
  'Chấm bi',
  'Kẻ sọc',
  'Giấy nhám',
  'Giấy vở',
  'Hoa mini',
  'Lấp lánh',
  'Trong suốt',
];
export const trims = [
  ['Minimal', 'Nét mực', 'Đường đôi', 'Góc ảnh', '#343131', 'Mũi tên cong'],
  ['Korean Pastel', 'Nơ lụa', 'Cánh đào', 'Thư Seoul', '#F292AB', 'Nơ mảnh'],
  ['Retro Film', 'Cuộn phim', 'Rạp cũ', 'Âm bản', '#493539', 'Cuộn băng'],
  ['Y2K', 'Chrome', 'Nhịp số', 'Kính tím', '#A88ADC', 'Bướm tím'],
  ['Love', 'Hẹn hò', 'Nụ hôn', 'Tình thư', '#DC455B', 'Trái tim đôi'],
  ['Birthday', 'Kẹo đường', 'Điều ước', 'Tiệc vui', '#EF9745', 'Bóng bay'],
  ['Graduation', 'Kỷ yếu', 'Bảng vàng', 'Ra trường', '#30496B', 'Mũ cử nhân'],
  ['Travel', 'Bưu thiếp', 'Lên đường', 'Hải trình', '#308788', 'Máy bay giấy'],
].flatMap(([group, a, b, c, color, art]) => [a, b, c].map((name, style) => ({ group, name, style, color, art })));
export const recipes = [
  ['Seoul Diary', 'Nơ mảnh', 'Hoa mini', 'Dear Seoul', 3, 6, 4, 2, 2],
  ['Cherry Date', 'Cặp anh đào', 'Trái tim đôi', 'Just us', 12, 3, 0, 3, 1],
  ['Pastel Picnic', 'Dâu tây', 'Cúc trắng', 'Một ngày thật vui', 4, 2, 0, 6, 3],
  ['Retro 35', 'Máy ảnh số', 'Đĩa CD', '35 MM', 6, 5, 5, 11, 5],
  ['Blue Summer', 'Biển xanh', 'Thuyền buồm', 'Summer days', 23, 1, 8, 0, 2],
  ['Best Friends', 'Đôi bạn', 'Cười cùng nhau', 'Mãi là bạn nhé', 5, 4, 0, 4, 6],
  ['Midnight Stars', 'Trăng non', 'Cụm sao', 'Midnight', 10, 8, 9, 5, 1],
  ['Birthday Cake', 'Bánh sinh nhật', 'Bóng bay', 'Happy Birthday', 16, 3, 0, 10, 3],
  ['Graduation Day', 'Mũ cử nhân', 'Bằng khen', 'Class of 2026', 19, 0, 0, 9, 7],
  ['Our Trip', 'Vali', 'Máy bay giấy', 'Hôm nay đi trốn', 21, 6, 0, 8, 4],
  ['Wedding Note', 'Nhẫn đính hôn', 'Thư tình', 'Our little moment', 14, 7, 0, 4, 1],
  ['Minimal Ink', 'Gạch chân', 'Tim phác', 'Besties', 0, 0, 0, 1, 0],
] as const;
export function applyRecipe(d: Sheet, index: number, replace = true): Sheet {
  const [, a, b, text, trim, pattern, bg, accent, face] = recipes[index];
  const items = [
    stickerLayer(a, 0.12, 0.094, 0.18),
    stickerLayer(b, 0.88, 0.86, 0.17),
    makeLayer(text, {
      label: { ...label(text, face), size: 5 },
      color: bg === 9 ? '#FFFFFF' : '#382C36',
      x: 0.5,
      y: 0.95,
      w: 0.76,
      h: 0.1,
    }),
  ];
  return {
    ...d,
    frame: undefined,
    trim,
    paper: { ...d.paper, image: undefined, color: colors[bg], accent: colors[accent], pattern: patterns[pattern] },
    layers: [...d.layers.filter((l) => !replace || !l.template), ...items.map((l) => ({ ...l, template: true }))],
  };
}
export function dates(timestamp: number) {
  const t = new Date(timestamp),
    pad = (n: number) => ('0' + n).slice(-2),
    dd = pad(t.getDate()),
    mm = pad(t.getMonth() + 1),
    yy = t.getFullYear(),
    time = pad(t.getHours()) + ':' + pad(t.getMinutes());
  return [
    dd + '/' + mm + '/' + yy,
    yy + '.' + mm + '.' + dd,
    dd + ' • ' + mm + ' • ' + yy + '   ' + time,
    time + '   ' + dd + '-' + mm + '-' + yy,
  ];
}
