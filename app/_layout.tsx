import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { localFonts } from '../src/theme/fonts';
import { palette } from '../src/theme/tokens';
import { AuthProvider } from '../src/features/auth/session';

export default function RootLayout() {
  useFonts(localFonts);
  return <AuthProvider><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }} /></AuthProvider>;
}
