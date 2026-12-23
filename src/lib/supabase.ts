import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { authStorage, prepareAuthCrypto } from '../adapters/auth-storage';
import { readSupabaseEnv } from '../schemas/supabase-env';
import type { Database } from '../types/database';

let client: SupabaseClient<Database> | undefined;

export function getSupabaseClient() {
  if (client) return client;
  const { url, publishableKey } = readSupabaseEnv({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_LOCAL_API_PORT: process.env.EXPO_PUBLIC_LOCAL_API_PORT,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ?? process.env.EXPO_PUBLIC_SUPABASE_KEY,
  }, __DEV__ && Platform.OS === 'ios' && process.env.EXPO_PUBLIC_LOCAL_LAN === '1');
  prepareAuthCrypto();
  client = createClient<Database>(url, publishableKey, { auth: {
    storage: authStorage, persistSession: true, autoRefreshToken: Platform.OS === 'web',
    detectSessionInUrl: false, flowType: 'pkce',
  } });
  return client;
}
