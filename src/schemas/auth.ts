import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const passwordSchema = z.string().min(8).refine((value) => new TextEncoder().encode(value).length <= 72);
const nativeCallback = 'kranktphotobooth://auth/callback';
export type CallbackKind = 'verify' | 'recovery';

export function authCallbackBase(webOrigin?: string) {
  if (!webOrigin) return nativeCallback;
  const url = new URL(webOrigin);
  const loopback = url.origin === 'http://localhost:8081' || url.origin === 'http://127.0.0.1:8081';
  const approved = process.env.EXPO_PUBLIC_AUTH_WEB_ORIGIN;
  if (!loopback && !(url.protocol === 'https:' && approved === url.origin)) {
    throw new Error('Auth origin is not allowed');
  }
  return url.origin + '/auth/callback';
}

export function parseAuthCallback(raw: string, base: string) {
  const url = new URL(raw);
  const expected = new URL(base);
  if (url.hash || url.username || url.password || url.protocol !== expected.protocol ||
      url.host !== expected.host || url.pathname !== expected.pathname ||
      [...url.searchParams.keys()].some((key) => !['flow', 'code', 'sb_flow_id'].includes(key))) return null;
  const flow = url.searchParams.getAll('flow');
  const codes = url.searchParams.getAll('code');
  const ids = url.searchParams.getAll('sb_flow_id');
  if (flow.length !== 1 || (flow[0] !== 'verify' && flow[0] !== 'recovery') ||
      codes.length !== 1 || !/^[a-zA-Z0-9_-]{16,512}$/.test(codes[0]) ||
      ids.length > 1 || (ids.length === 1 && !/^[a-zA-Z0-9_-]{8,64}$/.test(ids[0]))) return null;
  return { kind: flow[0], code: codes[0], flowId: ids[0] };
}
