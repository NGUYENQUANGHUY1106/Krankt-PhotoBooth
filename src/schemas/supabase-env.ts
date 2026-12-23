import 'react-native-url-polyfill/auto';
import { z } from 'zod';

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]', '10.0.2.2']);

export function readSupabaseEnv(values: Record<string, string | undefined>, allowLocalLan = false) {
  const parsed = z.object({
    EXPO_PUBLIC_SUPABASE_URL: z.url().refine((value) => {
      const url = new URL(value);
      const privateIpv4 = /^(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+$/.test(url.hostname);
      // start-local verifies the sandbox port against Supabase CLI before launching Metro.
      const localLan = allowLocalLan && privateIpv4 && url.port !== '0' &&
        (url.port || '80') === values.EXPO_PUBLIC_LOCAL_API_PORT;
      const allowedProtocol = url.protocol === 'https:' ||
        (url.protocol === 'http:' && (localHosts.has(url.hostname) || localLan));
      return allowedProtocol && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash;
    }),
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().regex(/^sb_publishable_[A-Za-z0-9_-]+$/),
  }).safeParse(values);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Missing or invalid Supabase configuration (${names}). See .env.example.`);
  }
  return {
    url: new URL(parsed.data.EXPO_PUBLIC_SUPABASE_URL).origin,
    publishableKey: parsed.data.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}
