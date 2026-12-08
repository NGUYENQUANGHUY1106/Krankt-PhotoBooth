import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { localFonts } from '../src/theme/fonts';
import { palette } from '../src/theme/tokens';

export default function RootLayout() {
  useFonts(localFonts);
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }} />;
}
