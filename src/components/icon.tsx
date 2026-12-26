import { Text } from 'react-native';
import { font, palette } from '../theme/tokens';

const glyphs = {
  sticker: 0xf1fc,
  title: 0xe264,
  brush: 0xe3ae,
  layers: 0xe53b,
  undo: 0xe166,
  redo: 0xe15a,
  delete: 0xe872,
  tune: 0xe429,
  crop: 0xe3be,
  favorite: 0xe87d,
  add: 0xe145,
  remove: 0xe15b,
  arrow_back: 0xe5c4,
  arrow_forward: 0xe5c8,
  cameraswitch: 0xefeb,
  check: 0xe668,
  check_circle: 0xf0be,
  chevron_right: 0xe5cc,
  close: 0xe5cd,
  error_outline: 0xf8b6,
  home: 0xe9b2,
  grid_view: 0xe9b0,
  info: 0xe88e,
  lock: 0xe899,
  mail: 0xe159,
  no_photography: 0xf1a8,
  palette: 0xe40a,
  photo_camera: 0xe412,
  photo_library: 0xe413,
  refresh: 0xe5d5,
  search: 0xef7a,
  splitscreen: 0xf06d,
  timer: 0xe425,
  view_agenda: 0xe8e9,
  visibility: 0xe8f4,
  visibility_off: 0xe8f5,
  auto_fix_high: 0xe663,
  filter_frames: 0xe3de,
  image: 0xe3f4,
} as const;

export type IconName = keyof typeof glyphs;

export function Icon({ name, size = 24, color = palette.ink }: { name: IconName; size?: number; color?: string }) {
  return (
    <Text aria-hidden allowFontScaling={false} style={{ fontFamily: font.icons, fontSize: size, lineHeight: size + 4, color }}>
      {String.fromCodePoint(glyphs[name])}
    </Text>
  );
}
