const assert = require('node:assert/strict');
const { execFileSync, execSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');

const api = 'http://127.0.0.1:56521';
const local = JSON.parse(execSync('npx.cmd --no-install supabase status --workdir .expo/b304-sandbox -o json', {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
}));
assert.equal(local.API_URL, api);
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const admin = createClient(api, local.SERVICE_ROLE_KEY, options);
const users = [];

async function createLink() {
  const email = `expiry-${randomUUID()}@example.test`;
  const password = `Aa8-${randomUUID()}`;
  const result = await admin.auth.admin.generateLink({
    type: 'signup', email, password, options: { redirectTo: 'http://localhost:8081/auth/callback?flow=verify' },
  });
  assert.ok(!result.error && result.data.user?.id);
  users.push(result.data.user.id);
  const url = new URL(result.data.properties.action_link);
  assert.equal(url.origin, api);
  assert.equal(url.pathname, '/auth/v1/verify');
  return { id: result.data.user.id, email, password, url };
}
async function verify(url) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 303);
  const redirect = new URL(response.headers.get('location'));
  assert.equal(redirect.origin, 'http://localhost:8081');
  return new URLSearchParams(redirect.hash.slice(1)).get('error_code') ?? redirect.searchParams.get('error_code');
}

async function main() {
  try {
    const aged = await createLink();
    assert.match(aged.id, /^[a-f0-9-]{36}$/);
    const sql = `update auth.users set confirmation_sent_at = now() - interval '30 days' where id = '${aged.id}' and email like 'expiry-%@example.test' and email_confirmed_at is null;`;
    const affected = execFileSync('docker.exe', ['exec', '-i', 'supabase_db_krankt-photobooth-b304-sandbox',
      'psql', '-X', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'], {
      input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'],
    });
    assert.match(affected, /UPDATE 1/);
    assert.equal(await verify(aged.url), 'otp_expired');
    const expiredUser = await admin.auth.admin.getUserById(aged.id);
    assert.ok(!expiredUser.error && !expiredUser.data.user.email_confirmed_at);
    const fresh = await createLink();
    assert.equal(await verify(fresh.url), null);
    console.log('PASS timestamp-expired verification link; fresh verification succeeds.');

    const persisted = new Map();
    const client = createClient(api, local.PUBLISHABLE_KEY, { auth: {
      ...options.auth, persistSession: true, storageKey: 'auth-expiry-synthetic',
      storage: {
        getItem: (key) => persisted.get(key) ?? null,
        setItem: (key, value) => { persisted.set(key, value); },
        removeItem: (key) => { persisted.delete(key); },
      },
    } });
    const signed = await client.auth.signInWithPassword({ email: fresh.email, password: fresh.password });
    assert.ok(!signed.error && signed.data.session?.refresh_token);
    const refresh = await client.auth.refreshSession();
    assert.ok(!refresh.error && refresh.data.session?.user.id === fresh.id);
    assert.notEqual(refresh.data.session.refresh_token, signed.data.session.refresh_token);
    const refreshedToken = refresh.data.session.refresh_token;
    const logout = await client.auth.signOut({ scope: 'local' });
    assert.ok(!logout.error && persisted.size === 0);
    assert.equal((await client.auth.getSession()).data.session, null);
    assert.ok((await client.auth.refreshSession({ refresh_token: refreshedToken })).error);
    console.log('PASS real refresh-token rotation, local logout, persisted-session cleanup and rejected refresh after logout.');
  } finally {
    for (const id of users) assert.equal((await admin.auth.admin.deleteUser(id)).error, null);
  }
}
main().catch((error) => {
  console.error('Local Auth expiry/session check failed:', error.stack?.split('\n').find((line) => line.includes('auth-expiry-session.cjs'))?.trim() ?? error.name);
  process.exitCode = 1;
});
