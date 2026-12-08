import 'react-native-url-polyfill/auto';
import { z } from 'zod';

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]', '10.0.2.2']);

const schema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.url().refine((value) => {
    const url = new URL(value);
    const allowedProtocol = url.protocol === 'https:' || (url.protocol === 'http:' && localHosts.has(url.hostname));
    return allowedProtocol && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash;
  }),
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().regex(/^sb_publishable_[A-Za-z0-9_-]+$/),
});

export function readSupabaseEnv(values: Record<string, string | undefined>) {
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Missing or invalid Supabase configuration (${names}). See .env.example.`);
  }
  return {
    url: new URL(parsed.data.EXPO_PUBLIC_SUPABASE_URL).origin,
    publishableKey: parsed.data.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}
