import { authCallbackBase, emailSchema, parseAuthCallback, passwordSchema } from '../../src/schemas/auth';

const code = 'cF45y2aZ-1593KgDD';
const flow = 'a34e3B9P_x3';

test('auth callback accepts only the expected app route with a single PKCE code', () => {
  const web = authCallbackBase('http://localhost:8081');
  expect(parseAuthCallback(`${web}?flow=recovery&code=${code}&sb_flow_id=${flow}`, web))
    .toEqual({ kind: 'recovery', code, flowId: flow });
  const native = authCallbackBase();
  expect(parseAuthCallback(`${native}?flow=verify&code=${code}`, native)?.kind).toBe('verify');
  expect(parseAuthCallback(`kranktphotobooth://external/callback?flow=verify&code=${code}`, native)).toBeNull();
  expect(parseAuthCallback(`${web}?flow=verify&code=${code}&code=${code}`, web)).toBeNull();
  expect(parseAuthCallback(`${web}?flow=verify&code=${code}&next=/admin`, web)).toBeNull();
  expect(parseAuthCallback(`${web}?flow=verify&code=${code}#unexpected`, web)).toBeNull();
  expect(() => authCallbackBase('https://unapproved.invalid')).toThrow();
});

test('normalizes email and checks password length in UTF-8 bytes', () => {
  expect(emailSchema.parse(' USER@Example.test ')).toBe('user@example.test');
  expect(passwordSchema.safeParse('short').success).toBe(false);
  expect(passwordSchema.safeParse('ế'.repeat(24)).success).toBe(true);
  expect(passwordSchema.safeParse('ế'.repeat(25)).success).toBe(false);
});
