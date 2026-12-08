import type { TextStyle, ViewStyle } from 'react-native';

export const palette = {
  canvas: '#FAF6EE',
  paper: '#FFFDF9',
  cream: '#F4ECE0',
  linen: '#EAE3D5',
  ink: '#263329',
  muted: '#5A554C',
  primary: '#8E2424',
  onPrimary: '#FFFFFF',
  rose: '#F5E2DF',
  onRose: '#5C1414',
  forest: '#234B35',
  gold: '#C59B48',
  onGold: '#262115',
  border: '#E2D9CB',
  borderStrong: '#CBBFA9',
  error: '#BA1A1A',
  scrim: 'rgba(38, 51, 41, 0.46)',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, section: 48 };
export const radius = { sm: 8, base: 12, md: 16, lg: 20, xl: 24, pill: 9999 };
export const touchTarget = 44;
export const breakpoints = { tablet: 768, desktop: 1024, content: 1200 };
export const motion = { stateChange: 150, surfaceEnter: 250, surfaceExit: 180, pressScale: 0.98 };
export const shadow: ViewStyle = { boxShadow: '0px 4px 16px -2px rgba(52, 60, 54, 0.06)' };

export const font = {
  display: 'PlayfairDisplay',
  body: 'BeVietnamPro-Regular',
  medium: 'BeVietnamPro-Medium',
  semibold: 'BeVietnamPro-SemiBold',
  handwriting: 'Caveat',
  icons: 'MaterialSymbolsOutlined',
};

export const type = {
  display: { fontFamily: font.display, fontSize: 48, lineHeight: 56, letterSpacing: -0.5 },
  displaySmall: { fontFamily: font.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.25 },
  headline: { fontFamily: font.display, fontSize: 36, lineHeight: 44, letterSpacing: -0.25 },
  headlineSmall: { fontFamily: font.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.2 },
  subheading: { fontFamily: font.display, fontSize: 24, lineHeight: 32 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 26 },
  titleSmall: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 24 },
  bodySmall: { fontFamily: font.body, fontSize: 14, lineHeight: 22 },
  label: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  labelSmall: { fontFamily: font.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  handwriting: { fontFamily: font.handwriting, fontSize: 20, lineHeight: 26 },
} satisfies Record<string, TextStyle>;
