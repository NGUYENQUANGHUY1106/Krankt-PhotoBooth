import { z } from 'zod';
import { byteLimit, type ImageKind, inspectImage } from './images.ts';
import { readBytes, sha256, type StorageAdapter } from './object-contract.ts';

const root = new URL('../../fixtures/frame-public/', import.meta.url);
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export async function fixturePlan() {
  const plan = [];
  for await (const frame of Deno.readDir(root)) {
    if (!frame.isDirectory || !uuid.test(frame.name)) continue;
    const directory = new URL(`${frame.name}/`, root);
    for await (const version of Deno.readDir(directory)) {
      if (!version.isDirectory || !uuid.test(version.name)) continue;
      const versionPath = `${frame.name}/${version.name}`;
      const assets = [];
      for (const kind of ['overlay', 'thumbnail'] as const) {
        const legacy_path = `${versionPath}/${kind}.png`;
        const bytes = await Deno.readFile(new URL(legacy_path, root));
        const metadata = await inspectImage(bytes, 'image/png', kind);
        const key = `${kind === 'overlay' ? 'frames' : 'thumbnails'}/${versionPath}/${metadata.sha256}.png`;
        assets.push({ kind, key, legacy_path, bytes, content_type: 'image/png' as const, ...metadata });
      }
      plan.push({ versionId: version.name, assets });
    }
  }
  return plan.sort((a, b) => a.versionId.localeCompare(b.versionId));
}

interface ImportTarget {
  storage: StorageAdapter;
  readLegacy(path: string, maxBytes: number): Promise<Uint8Array<ArrayBuffer>>;
  readPublic?(key: string, size: number, mime: string): Promise<Uint8Array<ArrayBuffer>>;
  record(
    versionId: string,
    assets: Array<{
      kind: ImageKind;
      legacy_path: string;
      content_type: string;
      file_size: number;
      width: number;
      height: number;
      sha256: string;
    }>,
  ): Promise<void>;
}

export async function importFixtures(plan: Awaited<ReturnType<typeof fixturePlan>>, target: ImportTarget) {
  let copied = 0;
  for (const frame of plan) {
    for (const asset of frame.assets) {
      const oldBytes = await target.readLegacy(asset.legacy_path, byteLimit(asset.kind));
      if (await sha256(oldBytes) !== asset.sha256) throw new Error('Fixture differs from the legacy object');
    }
    for (const asset of frame.assets) {
      await target.storage.publishAsset(asset.key, asset.bytes, asset.content_type);
      const info = await target.storage.validateObject('public', asset.key);
      if (
        info.size !== asset.file_size || info.contentType !== asset.content_type ||
        await sha256(await target.storage.download('public', asset.key, asset.file_size)) !== asset.sha256
      ) {
        throw new Error('Published fixture failed verification');
      }
      if (
        target.readPublic &&
        await sha256(await target.readPublic(asset.key, asset.file_size, asset.content_type)) !== asset.sha256
      ) {
        throw new Error('Public URL does not serve the verified fixture');
      }
      copied++;
    }
    await target.record(frame.versionId, frame.assets.map(({ bytes: _bytes, key: _key, ...metadata }) => metadata));
  }
  return copied;
}

async function main() {
  if (Deno.args.some((arg) => arg !== '--apply')) throw new Error('Use --apply for an approved staging import');
  const plan = await fixturePlan();
  if (!Deno.args.includes('--apply')) {
    console.log(
      `Dry run: ${plan.length} versions, ${
        plan.reduce((count, frame) => count + frame.assets.length, 0)
      } verified source PNGs.`,
    );
    return;
  }
  const config = z.object({
    SUPABASE_URL: z.url(),
    APPROVED_FIXTURE_SUPABASE_ORIGIN: z.url(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
    R2_ENDPOINT: z.url(),
    R2_PUBLIC_BASE_URL: z.url(),
    R2_ACCESS_KEY_ID: z.string().min(1),
    R2_SECRET_ACCESS_KEY: z.string().min(1),
    R2_PUBLIC_BUCKET: z.string().min(1),
    R2_PRIVATE_BUCKET: z.string().min(1),
    B303EXT_APPROVED_R2_ENDPOINT: z.url(),
    B303EXT_APPROVED_R2_ORIGIN: z.url(),
    B303EXT_APPROVED_R2_PUBLIC_BUCKET: z.string().min(1),
    B303EXT_APPROVED_R2_PRIVATE_BUCKET: z.string().min(1),
  }).safeParse(Deno.env.toObject());
  if (!config.success) throw new Error('Staging import configuration is missing');
  const env = config.data;
  const supabaseUrl = new URL(env.SUPABASE_URL);
  const supabaseOrigin = supabaseUrl.origin;
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(supabaseUrl.hostname) ||
    !new URL(env.R2_PUBLIC_BASE_URL).hostname.endsWith('.r2.dev') ||
    env.APPROVED_FIXTURE_SUPABASE_ORIGIN !== supabaseOrigin ||
    new URL(env.R2_ENDPOINT).origin !== env.B303EXT_APPROVED_R2_ENDPOINT ||
    new URL(env.R2_PUBLIC_BASE_URL).origin !== env.B303EXT_APPROVED_R2_ORIGIN ||
    env.R2_PUBLIC_BUCKET !== env.B303EXT_APPROVED_R2_PUBLIC_BUCKET ||
    env.R2_PRIVATE_BUCKET !== env.B303EXT_APPROVED_R2_PRIVATE_BUCKET
  ) {
    throw new Error('Fixture importer requires an approved local database and R2 development buckets');
  }
  const { createClient } = await import('@supabase/supabase-js');
  const { R2Storage } = await import('./storage.ts');
  const db = createClient(supabaseOrigin, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const storage = new R2Storage({
    endpoint: env.R2_ENDPOINT,
    publicOrigin: env.R2_PUBLIC_BASE_URL,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    buckets: { public: env.R2_PUBLIC_BUCKET, private: env.R2_PRIVATE_BUCKET },
  });
  const count = await importFixtures(plan, {
    storage,
    async readLegacy(path, maxBytes) {
      const response = await fetch(`${supabaseOrigin}/storage/v1/object/public/frame-public/${path}`, {
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok || !response.body) throw new Error('Legacy fixture download failed');
      return readBytes(response.body, Number(response.headers.get('content-length')), maxBytes);
    },
    async readPublic(key, size, mime) {
      const response = await fetch(storage.getPublicUrl(key), { signal: AbortSignal.timeout(15_000) });
      if (!response.ok || !response.body || response.headers.get('content-type')?.split(';')[0] !== mime) {
        await response.body?.cancel();
        throw new Error('Public fixture download failed');
      }
      return readBytes(response.body, size, size);
    },
    async record(versionId, assets) {
      const { error } = await db.rpc('r2_mirror_legacy', { p_version_id: versionId, p_assets: assets });
      if (error) throw new Error('Fixture manifest could not be recorded');
    },
  });
  console.log(`Verified ${count} objects for ${plan.length} fixture versions.`);
}

if (import.meta.main) {
  try {
    await main();
  } catch {
    console.error('Fixture import failed. Check staging target, source fixture and service configuration.');
    Deno.exitCode = 1;
  }
}
