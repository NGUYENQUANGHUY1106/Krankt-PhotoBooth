const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const { createClient } = require('@supabase/supabase-js');

const origin = 'http://127.0.0.1:56321';
const options = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } };

test('anonymous API cannot read the catalog or call the publish RPC', async () => {
  const key = process.env.PHOTOBOOTH_TEST_SUPABASE_PUBLISHABLE_KEY;
  assert.match(key ?? '', /^sb_publishable_[\w-]+$/);
  const client = createClient(origin, key, options);
  const catalog = await client.from('frames').select('id');
  assert.equal(catalog.error?.code, '42501');
  const publish = await client.rpc('publish_frame', {
    p_actor_id: null, p_frame_id: null, p_version_id: null, p_request_id: null,
  });
  assert.notEqual(publish.error, null);
  assert.ok([401, 403, 404].includes(publish.status));
});

test('authenticated users cannot read drafts, write catalog or Storage, or grant themselves admin', async (t) => {
  const publicKey = process.env.PHOTOBOOTH_TEST_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.PHOTOBOOTH_TEST_SUPABASE_SECRET_KEY;
  assert.ok(publicKey?.startsWith('sb_publishable_'), 'Set the local publishable key');
  assert.ok(secretKey?.startsWith('sb_secret_'), 'Set the local secret key for fixture setup');

  const client = createClient(origin, publicKey, options);
  const fixtureSetup = createClient(origin, secretKey, options);
  const fixtureId = randomUUID();
  const credentials = { email: `b303-${fixtureId}@example.com`, password: randomUUID() };
  const draftPath = `${fixtureId}/${randomUUID()}/thumbnail.png`;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf1UAAAAASUVORK5CYII=', 'base64');

  const account = await fixtureSetup.auth.admin.createUser({ ...credentials, email_confirm: true });
  assert.equal(account.error?.message, undefined, 'Create synthetic account');
  const userId = account.data.user.id;
  t.after(async () => {
    const removed = await fixtureSetup.auth.admin.deleteUser(userId);
    assert.equal(removed.error?.message, undefined, 'Remove synthetic account');
  });

  const fixtures = fixtureSetup.storage.from('frame-drafts');
  const stored = await fixtures.upload(draftPath, png, { contentType: 'image/png' });
  assert.equal(stored.error?.message, undefined, 'Upload private fixture');
  t.after(async () => {
    const removed = await fixtures.remove([draftPath]);
    assert.equal(removed.error?.message, undefined, 'Remove private fixture');
  });

  const signedIn = await client.auth.signInWithPassword(credentials);
  assert.equal(signedIn.error?.message, undefined, 'Sign in as a non-admin');
  assert.equal(signedIn.data.user.id, userId);

  const catalog = await client.from('frames').select('id,status');
  assert.equal(catalog.error, null);
  assert.equal(catalog.data.length, 6);
  assert.ok(catalog.data.every((frame) => frame.status === 'published'));

  const write = await client.from('categories').insert({ slug: `blocked-${fixtureId}`, name: 'Blocked' });
  assert.equal(write.error?.code, '42501');
  const promote = await client.schema('private').from('admin_memberships').insert({ user_id: userId });
  assert.equal(promote.status, 406, 'Private membership schema is absent from the Data API');

  const drafts = client.storage.from('frame-drafts');
  assert.ok((await drafts.download(draftPath)).error, 'Private fixture download must be denied');
  const draftList = await drafts.list(fixtureId);
  assert.equal(draftList.error, null);
  assert.deepEqual(draftList.data, []);
  for (const bucket of ['frame-drafts', 'frame-public']) {
    const upload = await client.storage.from(bucket).upload(`${fixtureId}/blocked.png`, png, { contentType: 'image/png' });
    assert.ok(upload.error, `Write to ${bucket} must be denied`);
  }
});

test('all twelve synthetic frame assets are served as actual PNGs', async () => {
  for (let index = 1; index <= 6; index++) {
    const suffix = String(index).padStart(12, '0');
    const frame = `10000000-0000-4000-8000-${suffix}`;
    const version = `20000000-0000-4000-8000-${suffix}`;
    const width = [1, 2, 5].includes(index) ? 800 : 1600;
    for (const [name, size] of [['overlay', [width, 2400]], ['thumbnail', [width / 8, 300]]]) {
      const result = await fetch(`${origin}/storage/v1/object/public/frame-public/${frame}/${version}/${name}.png`);
      assert.equal(result.status, 200, `${frame}/${name}`);
      assert.match(result.headers.get('content-type') ?? '', /^image\/png\b/);
      const bytes = Buffer.from(await result.arrayBuffer());
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], size);
    }
  }
});
