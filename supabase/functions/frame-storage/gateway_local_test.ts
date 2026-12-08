import assert from 'node:assert/strict';
import { CreateBucketCommand, GetObjectCommand, HeadObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient } from '@supabase/supabase-js';
import { createStorageHandler, RpcError } from './handler.ts';
import { fixturePlan, importFixtures } from './import-fixtures.ts';
import { readBytes, sha256 } from './object-contract.ts';
import { R2Storage } from './storage.ts';

const fixture = {
  api: 'http://127.0.0.1:56421',
  s3: 'http://127.0.0.1:56426',
  db: 'supabase_db_krankt-photobooth-b303ext-fresh',
};

const useStaging = Deno.env.get('RUN_B303EXT_CLOUDFLARE_TEST') === '1';

function env(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing local test setting ${name}`);
  return value;
}

async function seedDraft(actor: string, frameId: string, versionId: string) {
  if (![actor, frameId, versionId].every((value) => /^[a-f0-9-]{36}$/.test(value))) {
    throw new Error('Invalid test UUID');
  }
  const command = new Deno.Command('docker', {
    args: ['exec', '-i', fixture.db, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q'],
    stdin: 'piped',
    stdout: 'null',
    stderr: 'piped',
  }).spawn();
  const writer = command.stdin.getWriter();
  await writer.write(new TextEncoder().encode(`
    insert into private.admin_memberships(user_id) values ('${actor}');
    insert into public.frames(id,category_id,layout_id,name,slug)
      select '${frameId}',id,'two','Synthetic R2 test','r2-${frameId}' from public.categories where slug='minimalist';
    insert into public.frame_versions(id,frame_id,version_no,width,height,background_color,license_source)
      values ('${versionId}','${frameId}',1,1600,2400,'#FFFFFF','test');
    insert into public.frame_slots(frame_version_id,slot_index,x,y,w,h) values
      ('${versionId}',0,0,0,1,0.5),('${versionId}',1,0,0.5,1,0.5);
  `));
  await writer.close();
  assert.ok((await command.output()).success, 'Create draft on disposable PostgreSQL');
}

Deno.test({
  name: useStaging
    ? 'Cloudflare R2 staging with local Supabase and 12 fixture mirrors'
    : 'real local Auth, PostgREST, S3 requests, and 12 fixture mirrors',
  ignore: !useStaging && Deno.env.get('RUN_B303EXT_GATEWAY_TEST') !== '1',
  async fn() {
    const opts = { auth: { persistSession: false, autoRefreshToken: false } };
    const trusted = createClient(fixture.api, env('B303EXT_TEST_SERVICE_KEY'), opts);
    const auth = createClient(fixture.api, env('B303EXT_TEST_PUBLISHABLE_KEY'), opts);
    const accessKeyId = env(useStaging ? 'R2_ACCESS_KEY_ID' : 'B303EXT_TEST_S3_ACCESS_KEY');
    const secretAccessKey = env(useStaging ? 'R2_SECRET_ACCESS_KEY' : 'B303EXT_TEST_S3_SECRET_KEY');
    const bucketId = crypto.randomUUID().slice(0, 8);
    const buckets = useStaging
      ? { private: env('R2_PRIVATE_BUCKET'), public: env('R2_PUBLIC_BUCKET') }
      : { private: `draft-test-${bucketId}`, public: `asset-test-${bucketId}` };
    const endpoint = useStaging ? env('R2_ENDPOINT').replace(/\/$/, '') : fixture.s3;
    const publicOrigin = useStaging ? env('R2_PUBLIC_BASE_URL').replace(/\/$/, '') : fixture.s3;
    if (useStaging) {
      assert.ok(
        endpoint === env('B303EXT_APPROVED_R2_ENDPOINT') && publicOrigin === env('B303EXT_APPROVED_R2_ORIGIN') &&
          buckets.public === env('B303EXT_APPROVED_R2_PUBLIC_BUCKET') &&
          buckets.private === env('B303EXT_APPROVED_R2_PRIVATE_BUCKET'),
        'R2 staging must match the approved endpoint, origin, and bucket pair',
      );
    }
    const s3 = new S3Client({
      endpoint,
      region: 'auto',
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
      defaultUserAgentProvider: () => Promise.resolve([['app/frame-storage-test', '1']]),
    });
    if (!useStaging) {
      await s3.send(new CreateBucketCommand({ Bucket: buckets.private }));
      await s3.send(new CreateBucketCommand({ Bucket: buckets.public }));
    }
    const storage = new R2Storage({ endpoint, publicOrigin, accessKeyId, secretAccessKey, buckets });
    const accounts: string[] = [];
    const transientKeys: Array<{ bucket: 'private' | 'public'; key: string }> = [];
    async function account() {
      const credentials = { email: `b303ext-${crypto.randomUUID()}@example.com`, password: crypto.randomUUID() };
      const signup = await trusted.auth.admin.createUser({ ...credentials, email_confirm: true });
      assert.ok(signup.data.user, 'Create synthetic Auth account');
      accounts.push(signup.data.user.id);
      const session = await auth.auth.signInWithPassword(credentials);
      assert.ok(session.data.session, 'Sign in through local Auth');
      return session.data.session;
    }

    try {
      const admin = await account();
      const regular = await account();
      const frameId = crypto.randomUUID();
      const versionId = crypto.randomUUID();
      await seedDraft(admin.user.id, frameId, versionId);
      const handler = createStorageHandler({
        storage,
        allowedOrigins: new Set(['https://web.example.test']),
        authenticate: async (token) => (await auth.auth.getUser(token)).data.user?.id ?? null,
        rpc: async (name, args) => {
          const { data, error } = await trusted.rpc(name, args);
          if (error) throw new RpcError(error.code);
          return data;
        },
      });
      const call = (body: unknown, token = admin.access_token) =>
        handler(
          new Request(`${fixture.api}/functions/v1/frame-storage`, {
            method: 'POST',
            headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }),
        );
      const plan = await fixturePlan();
      const copied = await importFixtures(plan, {
        storage,
        async readLegacy(path, limit) {
          const response = await fetch(`${fixture.api}/storage/v1/object/public/frame-public/${path}`);
          assert.ok(response.ok && response.body, 'Read real legacy Storage fixture');
          return readBytes(response.body, Number(response.headers.get('content-length')), limit);
        },
        async record(version, assets) {
          const { error } = await trusted.rpc('r2_mirror_legacy', { p_version_id: version, p_assets: assets });
          assert.equal(error?.code, undefined, 'Record verified manifest via REST RPC');
        },
      });
      assert.equal(copied, 12);
      if (useStaging) {
        for (const { assets } of plan) {
          for (const asset of assets) {
            const result = await fetch(storage.getPublicUrl(asset.key));
            assert.equal(result.status, 200, 'Anonymous public delivery');
            assert.match(result.headers.get('content-type') ?? '', /^image\/png\b/);
            assert.equal(
              await sha256(new Uint8Array(await result.arrayBuffer())),
              asset.sha256,
              'Public path serves original fixture bytes',
            );
          }
        }
        console.log('Verified 12 staged PNGs by anonymous GET and SHA-256.');
      }
      const thumbnail = plan[0].assets.find(({ kind }) => kind === 'thumbnail')!;
      const input = {
        action: 'requestUpload',
        versionId,
        kind: 'thumbnail',
        contentType: thumbnail.content_type,
        expectedBytes: thumbnail.file_size,
      };
      assert.equal((await call(input, regular.access_token)).status, 403);
      assert.equal((await call(input, 'invalid')).status, 401);
      const reserved = await call(input);
      assert.equal(reserved.status, 200);
      const { uploadId, upload } = await reserved.json();
      const incomingKey = new URL(upload.url).pathname.slice(buckets.private.length + 2);
      assert.ok(incomingKey.startsWith(`drafts/incoming/${frameId}/${versionId}/`));
      transientKeys.push({ bucket: 'private', key: incomingKey }, {
        bucket: 'private',
        key: incomingKey.replace('drafts/incoming/', 'drafts/verified/'),
      });
      const put = (headers: Record<string, string>) =>
        fetch(upload.url, { method: 'PUT', headers, body: thumbnail.bytes });
      for (
        const [headers, status] of [[{ ...upload.headers, 'Content-Type': 'image/webp' }, 403], [upload.headers, 200], [
          upload.headers,
          412,
        ]] as const
      ) {
        const result = await put(headers);
        await result.body?.cancel();
        assert.equal(result.status, status, 'Signed PUT and conditional overwrite behavior');
      }
      assert.equal((await call({ action: 'finalizeUpload', uploadId })).status, 200);

      const signed = await (await call({ action: 'previewDraft', uploadId })).json();
      const downloadUrl = new URL(signed.download.url);
      const direct = await fetch(`${downloadUrl.origin}${downloadUrl.pathname}`);
      if (useStaging && direct.status === 400) {
        assert.ok(/<Code>InvalidArgument<\/Code>/.test(await direct.text()), 'R2 rejects an unsigned private request');
      } else {
        assert.equal(direct.status, 403);
        await direct.body?.cancel();
      }
      const fetched = await fetch(downloadUrl);
      assert.equal(fetched.status, 200);
      assert.equal(await sha256(new Uint8Array(await fetched.arrayBuffer())), thumbnail.sha256);
      const expired = await getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: buckets.private,
          Key: transientKeys[1].key,
        }),
        { expiresIn: 1, signingDate: new Date(Date.now() - 120_000) },
      );
      const denied = await fetch(expired);
      assert.equal(denied.status, 403, 'Expired signature is rejected');
      await denied.body?.cancel();

      const publish = { action: 'publish', frameId, versionId, requestId: crypto.randomUUID(), thumbnailId: uploadId };
      transientKeys.push({ bucket: 'public', key: `thumbnails/${frameId}/${versionId}/${thumbnail.sha256}.png` });
      assert.deepEqual(await (await call(publish)).json(), { versionId });
      assert.deepEqual(await (await call(publish)).json(), { versionId });
      const reader = createClient(fixture.api, env('B303EXT_TEST_PUBLISHABLE_KEY'), {
        ...opts,
        global: { headers: { Authorization: `Bearer ${regular.access_token}` } },
      });
      const assets = await reader.from('frame_version_assets').select('object_key').eq('frame_version_id', versionId)
        .single();
      assert.ok(assets.data, 'Authenticated reader sees the published version manifest');
      const head = await s3.send(new HeadObjectCommand({ Bucket: buckets.public, Key: assets.data.object_key }));
      assert.equal(head.CacheControl, 'public, max-age=31536000, immutable');
    } finally {
      try {
        for (const { bucket, key } of transientKeys) await storage.deleteObject(bucket, key);
      } finally {
        for (const id of accounts) await trusted.auth.admin.deleteUser(id);
        s3.destroy();
      }
    }
  },
});
