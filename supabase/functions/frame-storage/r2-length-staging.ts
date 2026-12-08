import assert from 'node:assert/strict';
import { chromium } from 'npm:playwright-core@1.65.2';
import { R2Storage } from './storage.ts';
import { sha256 } from './object-contract.ts';

const endpoint = Deno.env.get('R2_ENDPOINT');
const origin = Deno.env.get('R2_PUBLIC_BASE_URL');
const publicBucket = Deno.env.get('R2_PUBLIC_BUCKET');
const privateBucket = Deno.env.get('R2_PRIVATE_BUCKET');
if (
  !endpoint || !origin || !publicBucket || !privateBucket ||
  !new URL(origin).hostname.endsWith('.r2.dev') ||
  endpoint !== Deno.env.get('B303EXT_APPROVED_R2_ENDPOINT') ||
  origin !== Deno.env.get('B303EXT_APPROVED_R2_ORIGIN') ||
  publicBucket !== Deno.env.get('B303EXT_APPROVED_R2_PUBLIC_BUCKET') ||
  privateBucket !== Deno.env.get('B303EXT_APPROVED_R2_PRIVATE_BUCKET')
) throw new Error('Explicitly approved staging buckets are required');

const storage = new R2Storage({
  endpoint, publicOrigin: origin, buckets: { public: publicBucket, private: privateBucket },
  accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID') ?? '',
  secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY') ?? '',
});
const key = `drafts/incoming/${crypto.randomUUID()}/${crypto.randomUUID()}/${crypto.randomUUID()}.png`;
const bytes = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l5sAAAAASUVORK5CYII='), (c) => c.charCodeAt(0));

let stage = 'signing';
try {
  const signed = await storage.createPresignedUploadUrl(key, 'image/png', bytes.length);
  stage = 'direct HTTP negative checks';
  for (const [body, type] of [[new Uint8Array(bytes.length + 1), 'image/png'],
    [bytes.slice(1), 'image/png'], [bytes, 'image/jpeg']] as const) {
    const response = await fetch(signed.url, {
      method: signed.method, headers: { ...signed.headers, 'Content-Type': type }, body,
    });
    await response.body?.cancel();
    assert.equal(response.status, 403);
  }
  console.log('R2 staging HTTP: rejected oversized, undersized and mismatched MIME requests.');
  stage = 'Chromium launch';
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    await page.goto('http://localhost:8081/status');
    assert.equal(new URL(page.url()).origin, 'http://localhost:8081');
    stage = 'Chromium concurrent uploads';
    const observed: number[] = [];
    page.on('response', (response) => {
      if (response.request().method() === 'PUT' && response.url() === signed.url) observed.push(response.status());
    });
    const send = (body: Uint8Array<ArrayBuffer>, mime: string) => page.evaluate(async ({ params, data, type }) => {
      const headers = { ...params.headers, 'Content-Type': type };
      try {
        return (await fetch(params.url, { method: params.method, headers, body: new Blob([Uint8Array.from(data)]) })).status;
      } catch { return null; }
    }, { params: signed, data: [...body], type: mime });
    const results = await Promise.all([send(bytes, 'image/png'), send(bytes, 'image/png')]);
    console.log('Browser PUT statuses:', results, 'network:', observed);
    assert.equal(results.filter((status) => status === 200).length, 1, 'Only one concurrent conditional PUT may write');
    assert.ok(observed.some((status) => [409, 412].includes(status)) ||
      results.some((status) => status === 409 || status === 412), 'Second conditional PUT must conflict');
    const info = await storage.validateObject('private', key);
    assert.deepEqual(info, { size: bytes.length, contentType: 'image/png' });
    assert.equal(await sha256(await storage.download('private', key, bytes.length)), await sha256(bytes));
    console.log('R2 staging Chromium: exact Blob accepted once under concurrent PUT, HEAD/GET/SHA-256 matched.');
  } finally {
    await browser.close();
  }
} catch (error) {
  const status = error instanceof assert.AssertionError && typeof error.actual === 'number' ? error.actual : undefined;
  console.error('R2 staging Content-Length probe failed at', stage, status ?? '');
  Deno.exitCode = 1;
} finally {
  try { await storage.deleteObject('private', key); }
  catch {
    console.error('The synthetic staging probe could not be removed.');
    Deno.exitCode = 1;
  }
}
