import { toBackendError } from '../../src/lib/backend-error';
import { readSupabaseEnv } from '../../src/schemas/supabase-env';

const publishable = 'sb_publishable_example';

test('validates public Supabase configuration for local and hosted development', () => {
  expect(readSupabaseEnv({
    EXPO_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:56321/',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
  })).toEqual({ url: 'http://127.0.0.1:56321', publishableKey: publishable });
  expect(readSupabaseEnv({
    EXPO_PUBLIC_SUPABASE_URL: 'https://example.test',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
  }).url).toBe('https://example.test');
});

test('rejects invalid public configuration without including supplied values in the error', () => {
  expect(() => readSupabaseEnv({
    EXPO_PUBLIC_SUPABASE_URL: 'http://example.test',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_fake-for-test',
  })).toThrow(/^Missing or invalid Supabase configuration \(EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY\)\. See \.env\.example\.$/);
});

test.each(['56521', '57321'])('allows only the configured Local LAN port %s when opted in', (port) => {
  const values = {
    EXPO_PUBLIC_SUPABASE_URL: `http://192.168.1.42:${port}`,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
    EXPO_PUBLIC_LOCAL_API_PORT: port,
  };
  expect(readSupabaseEnv(values, true).url).toBe(values.EXPO_PUBLIC_SUPABASE_URL);
  expect(() => readSupabaseEnv(values)).toThrow();
  for (const wrongPort of [undefined, '', '0', '1234', '65536']) {
    expect(() => readSupabaseEnv({ ...values, EXPO_PUBLIC_LOCAL_API_PORT: wrongPort }, true)).toThrow();
  }
  expect(() => readSupabaseEnv({ ...values, EXPO_PUBLIC_SUPABASE_URL: 'http://192.168.1.42:1234' }, true)).toThrow();
  expect(() => readSupabaseEnv({ ...values, EXPO_PUBLIC_SUPABASE_URL: `http://203.0.113.42:${port}` }, true)).toThrow();
});

test.each([
  [{ status: 401 }, 'AUTH_REQUIRED', false],
  [{ status: 401, code: 'PGRST301' }, 'AUTH_INVALID', false],
  [{ code: '42501' }, 'FORBIDDEN', false],
  [{ code: '23505' }, 'CONFLICT', false],
  [{ code: '23514' }, 'VALIDATION_ERROR', false],
  [{ status: 429 }, 'RATE_LIMITED', true],
  [{ status: 0 }, 'NETWORK_ERROR', true],
  [{ status: 500, message: 'SQL details' }, 'BACKEND_ERROR', false],
] as const)('maps %j to a safe message', (error, code, retryable) => {
  const result = toBackendError(error);
  expect(result).toMatchObject({ code, retryable });
  expect(result.message).not.toContain('SQL');
});
