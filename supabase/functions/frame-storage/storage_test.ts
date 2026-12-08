import assert from 'node:assert/strict';
import jpeg from 'jpeg-js';
import { encode as encodeWebp } from '@stacksjs/ts-webp';
import { createStorageHandler, RpcError } from './handler.ts';
import { fixturePlan, importFixtures } from './import-fixtures.ts';
import { inspectImage, thumbnailFromOverlay } from './images.ts';
import {
  type Bucket,
  InvalidImage,
  readBytes,
  type SignedRequest,
  type StorageAdapter,
  StorageConflict,
  StorageMissing,
  storeOnce,
} from './object-contract.ts';
import { R2Storage } from './storage.ts';

class MockStorage implements StorageAdapter {
  readonly objects = new Map<string, { bytes: Uint8Array<ArrayBuffer>; contentType: string }>();
  readonly deleted: string[] = [];

  async upload(bucket: Bucket, key: string, bytes: Uint8Array<ArrayBuffer>, contentType: string) {
    const path = `${bucket}/${key}`;
    if (this.objects.has(path)) throw new StorageConflict();
    await Promise.resolve();
    this.objects.set(path, { bytes: bytes.slice(), contentType });
  }

  async download(bucket: Bucket, key: string, maxBytes: number) {
    const item = this.objects.get(`${bucket}/${key}`);
    if (!item) throw new StorageMissing();
    if (item.bytes.length > maxBytes) throw new InvalidImage();
    return await Promise.resolve(item.bytes.slice());
  }

  async validateObject(bucket: Bucket, key: string) {
    const item = this.objects.get(`${bucket}/${key}`);
    if (!item) throw new StorageMissing();
    return await Promise.resolve({ size: item.bytes.length, contentType: item.contentType });
  }

  async deleteObject(bucket: Bucket, key: string) {
    await Promise.resolve();
    this.objects.delete(`${bucket}/${key}`);
    this.deleted.push(`${bucket}/${key}`);
  }

  getPublicUrl(key: string) {
    return `https://public.example.test/${key}`;
  }

  async createPresignedUploadUrl(key: string, contentType: string): Promise<SignedRequest> {
    return await Promise.resolve({
      url: `https://signing.example.test/${key}`,
      method: 'PUT',
      headers: { 'Content-Type': contentType, 'If-None-Match': '*' },
      expiresAt: new Date(Date.now() + 120_000).toISOString(),
    });
  }

  async createPresignedDownloadUrl(key: string): Promise<SignedRequest> {
    return await Promise.resolve({
      url: `https://signing.example.test/${key}`,
      method: 'GET',
      headers: {},
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
  }

  publishAsset(key: string, bytes: Uint8Array<ArrayBuffer>, contentType: string) {
    return storeOnce(this, 'public', key, bytes, contentType);
  }
}

const versionId = '01111111-1111-4111-8111-111111111111';
const frameId = '02222222-2222-4222-8222-222222222222';
const uploadId = '03333333-3333-4333-8333-333333333333';
const requestId = '04444444-4444-4444-8444-444444444444';
const lease = '05555555-5555-4555-8555-555555555555';
const incoming = `drafts/incoming/${frameId}/${versionId}/${uploadId}.png`;
const verified = `drafts/verified/${frameId}/${versionId}/${uploadId}.png`;
const fixtures = await fixturePlan();
const thumbnail = fixtures[0].assets.find((asset) => asset.kind === 'thumbnail')!;

Deno.test('S3 presigner restricts key namespaces and signs required headers and expiry', async () => {
  const adapter = new R2Storage({
    endpoint: 'https://s3.example.test',
    publicOrigin: 'https://cdn.example.test',
    accessKeyId: 'unit-test-id',
    secretAccessKey: 'unit-test-value',
    buckets: { private: 'private-test', public: 'public-test' },
  });
  const put = await adapter.createPresignedUploadUrl(incoming, 'image/png', thumbnail.file_size);
  const signed = new URL(put.url);
  assert.equal(signed.pathname, `/private-test/${incoming}`);
  assert.equal(signed.searchParams.get('X-Amz-Expires'), '120');
  assert.equal(signed.searchParams.get('X-Amz-SignedHeaders'), 'content-length;content-type;host;if-none-match');
  assert.ok(signed.searchParams.has('X-Amz-Signature'));
  const get = new URL((await adapter.createPresignedDownloadUrl(verified)).url);
  assert.equal(get.searchParams.get('X-Amz-Expires'), '60');
  assert.equal(get.searchParams.get('response-cache-control'), 'private, no-store');
  await assert.rejects(adapter.createPresignedUploadUrl(verified, 'image/png', thumbnail.file_size));
  await assert.rejects(adapter.createPresignedUploadUrl(incoming, 'image/png', 0));
  await assert.rejects(adapter.createPresignedDownloadUrl(incoming));
  assert.throws(() => adapter.getPublicUrl('../private-secret'));
  assert.equal(adapter.getPublicUrl(thumbnail.key), `https://cdn.example.test/${thumbnail.key}`);
});

Deno.test('validates PNG, JPEG and WebP, builds transparent thumbnails, and rejects corrupt bytes', async () => {
  const overlay = fixtures[0].assets.find((asset) => asset.kind === 'overlay')!;
  const generated = await inspectImage(thumbnailFromOverlay(overlay.bytes), 'image/png', 'thumbnail');
  assert.equal(generated.height, 320);
  const pixels = {
    width: 2,
    height: 2,
    data: new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 255]),
  };
  assert.equal((await inspectImage(new Uint8Array(jpeg.encode(pixels).data), 'image/jpeg', 'thumbnail')).width, 2);
  assert.equal(
    (await inspectImage(new Uint8Array(encodeWebp(pixels, { lossless: true })), 'image/webp', 'thumbnail')).height,
    2,
  );
  await assert.rejects(inspectImage(overlay.bytes.slice(0, -2), 'image/png', 'overlay'), InvalidImage);
  await assert.rejects(inspectImage(new TextEncoder().encode('<svg/>'), 'image/png', 'thumbnail'), InvalidImage);
  const oversized = new Uint8Array(500 * 1024 + 1);
  await assert.rejects(inspectImage(oversized, 'image/png', 'thumbnail'), InvalidImage);
  const invalidDimensions = overlay.bytes.slice();
  new DataView(invalidDimensions.buffer).setUint32(16, 10_000);
  await assert.rejects(inspectImage(invalidDimensions, 'image/png', 'overlay'), InvalidImage);
  const overrun = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2]));
      controller.close();
    },
  });
  await assert.rejects(readBytes(overrun, 1, 1), InvalidImage);
});

Deno.test('imports all fixture pairs twice and rejects a mismatched legacy source before writing', async () => {
  const storage = new MockStorage();
  const old = new Map(
    fixtures.flatMap(({ assets }) => assets.map((asset) => [asset.legacy_path, asset.bytes] as const)),
  );
  const recorded = new Map<string, string>();
  const target = {
    storage,
    readLegacy: (path: string) => Promise.resolve(old.get(path)!),
    readPublic: (key: string, size: number) => storage.download('public', key, size),
    record: (version: string, assets: unknown) => {
      const encoded = JSON.stringify(assets);
      assert.equal(recorded.get(version) ?? encoded, encoded);
      recorded.set(version, encoded);
      return Promise.resolve();
    },
  };
  assert.equal(await importFixtures(fixtures, target), 12);
  assert.equal(await importFixtures(fixtures, target), 12);
  assert.equal(storage.objects.size, 12);
  assert.equal(recorded.size, 6);
  const empty = new MockStorage();
  await assert.rejects(
    importFixtures(fixtures, { ...target, storage: empty, readLegacy: () => Promise.resolve(new Uint8Array([0])) }),
  );
  assert.equal(empty.objects.size, 0);
  await assert.rejects(importFixtures(fixtures, {
    ...target,
    readPublic: () => Promise.resolve(new Uint8Array([0])),
    record: () => assert.fail('Public download must match before recording metadata'),
  }), /Public URL does not serve the verified fixture/);
  await assert.rejects(storage.publishAsset(thumbnail.key, new Uint8Array([0]), 'image/png'), StorageConflict);
});

Deno.test('Edge requires bearer and approved origin, verifies upload, retries publish and cleans private staging', async () => {
  const storage = new MockStorage();
  const allowed = 'https://app.example.test';
  const uploaded = {
    id: uploadId,
    version_id: versionId,
    kind: 'thumbnail',
    content_type: 'image/png',
    expected_bytes: thumbnail.file_size,
    incoming_key: incoming,
    verified_key: verified,
    status: 'reserved',
    asset: null as unknown,
  };
  let failedCommit = false;
  let committed = false;
  const handler = createStorageHandler({
    allowedOrigins: new Set([allowed]),
    storage,
    authenticate: (token) => Promise.resolve(token === 'bad' ? null : token),
    rpc: (name, args) => {
      if (args.p_actor_id !== 'admin') throw new RpcError('42501');
      switch (name) {
        case 'r2_reserve_upload':
        case 'r2_get_upload':
          return Promise.resolve(uploaded);
        case 'r2_finalize_upload':
          assert.equal(args.p_sha256, thumbnail.sha256);
          uploaded.status = 'verified';
          uploaded.asset = thumbnail;
          return Promise.resolve(uploaded);
        case 'r2_prepare_publish':
          return Promise.resolve(
            committed ? { status: 'committed', version_id: versionId } : {
              status: 'pending',
              lease,
              lease_until: new Date(Date.now() + 120_000).toISOString(),
              assets: [{ ...thumbnail, object_key: thumbnail.key, verified_key: verified }],
            },
          );
        case 'r2_commit_publish':
          if (!failedCommit) {
            failedCommit = true;
            throw new RpcError('XX000');
          }
          committed = true;
          return Promise.resolve(versionId);
        case 'r2_claim_cleanup':
          return Promise.resolve({ kind: 'upload', id: uploadId, token: lease, keys: [incoming, verified] });
        case 'r2_finish_cleanup':
          return Promise.resolve(true);
      }
    },
  });
  const request = (body: unknown, token = 'admin', origin = allowed) =>
    handler(
      new Request('http://localhost/edge', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', origin },
        body: JSON.stringify(body),
      }),
    );
  const reserve = {
    action: 'requestUpload',
    versionId,
    kind: 'thumbnail',
    contentType: 'image/png',
    expectedBytes: thumbnail.file_size,
  };
  assert.equal((await request(reserve, 'bad')).status, 401);
  assert.equal((await request(reserve, 'user')).status, 403);
  assert.equal((await request(reserve, 'admin', 'https://other.example.test')).status, 403);
  assert.equal((await request({ ...reserve, objectKey: 'injected' })).status, 400);
  const response = await request(reserve);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).upload.method, 'PUT');
  assert.equal((await request({ action: 'previewDraft', uploadId })).status, 409);
  assert.equal((await request({ action: 'finalizeUpload', uploadId })).status, 404);
  await storage.upload('private', incoming, thumbnail.bytes, thumbnail.content_type);
  assert.equal((await request({ action: 'finalizeUpload', uploadId })).status, 200);
  assert.equal((await (await request({ action: 'previewDraft', uploadId })).json()).download.method, 'GET');
  const publish = { action: 'publish', frameId, versionId, requestId, thumbnailId: uploadId };
  assert.equal((await request(publish)).status, 503);
  assert.ok(storage.objects.has(`public/${thumbnail.key}`));
  assert.deepEqual(await (await request(publish)).json(), { versionId });
  assert.deepEqual(await (await request(publish)).json(), { versionId });
  assert.deepEqual(await (await request({ action: 'cleanup' })).json(), { processed: true });
  assert.deepEqual([...storage.objects.keys()], [`public/${thumbnail.key}`]);
});
