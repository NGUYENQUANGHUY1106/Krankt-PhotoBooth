import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { createStorageHandler, RpcError } from './handler.ts';
import { R2Storage } from './storage.ts';

const origin = z.url().refine((value) => {
  const url = new URL(value);
  return url.origin === value && (url.protocol === 'https:' ||
    (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)));
});
const bucket = z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/);
const env = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  R2_ENDPOINT: origin,
  R2_PUBLIC_BASE_URL: origin,
  R2_PUBLIC_BUCKET: bucket,
  R2_PRIVATE_BUCKET: bucket,
  R2_ALLOWED_ORIGINS: z.string().transform((value) => value.split(',').map((item) => item.trim())).pipe(
    z.array(origin).min(1),
  ),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
});

function initialize() {
  const config = env.safeParse(Deno.env.toObject());
  if (!config.success) throw new Error('Missing or invalid frame storage configuration');
  const values = config.data;
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const auth = createClient(values.SUPABASE_URL, values.SUPABASE_ANON_KEY, options);
  const trusted = createClient(values.SUPABASE_URL, values.SUPABASE_SERVICE_ROLE_KEY, options);
  return createStorageHandler({
    allowedOrigins: new Set(values.R2_ALLOWED_ORIGINS),
    storage: new R2Storage({
      endpoint: values.R2_ENDPOINT,
      publicOrigin: values.R2_PUBLIC_BASE_URL,
      accessKeyId: values.R2_ACCESS_KEY_ID,
      secretAccessKey: values.R2_SECRET_ACCESS_KEY,
      buckets: { private: values.R2_PRIVATE_BUCKET, public: values.R2_PUBLIC_BUCKET },
    }),
    authenticate: async (token) => {
      const { data, error } = await auth.auth.getUser(token);
      return error ? null : data.user?.id ?? null;
    },
    rpc: async (name, args) => {
      const { data, error } = await trusted.rpc(name, args);
      if (error) throw new RpcError(error.code);
      return data;
    },
  });
}

let handler: ReturnType<typeof initialize> | undefined;
Deno.serve((request) => {
  try {
    handler ??= initialize();
    return handler(request);
  } catch {
    return Response.json({ code: 'STORAGE_UNAVAILABLE' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
});
