import { z } from 'zod';
import { byteLimit, inspectImage, thumbnailFromOverlay } from './images.ts';
import {
  InvalidImage,
  sha256,
  type StorageAdapter,
  StorageConflict,
  StorageMissing,
  storeOnce,
} from './object-contract.ts';

const id = z.uuid();
const mime = z.enum(['image/png', 'image/jpeg', 'image/webp']);
const kind = z.enum(['thumbnail', 'overlay']);
const operation = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('requestUpload'),
    versionId: id,
    kind,
    contentType: mime,
    expectedBytes: z.int().positive(),
  }),
  z.strictObject({ action: z.literal('finalizeUpload'), uploadId: id }),
  z.strictObject({ action: z.literal('previewDraft'), uploadId: id }),
  z.strictObject({ action: z.literal('generateThumbnail'), uploadId: id }),
  z.strictObject({
    action: z.literal('publish'),
    frameId: id,
    versionId: id,
    requestId: id,
    thumbnailId: id,
    overlayId: id.optional(),
  }),
  z.strictObject({ action: z.literal('cleanup') }),
]);

const content = z.object({
  width: z.int().positive(),
  height: z.int().positive(),
  file_size: z.int().positive(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
const intentSchema = z.object({
  id,
  version_id: id,
  kind,
  content_type: mime,
  expected_bytes: z.int().positive(),
  status: z.enum(['reserved', 'verified']),
  incoming_key: z.string(),
  verified_key: z.string(),
  asset: content.nullable(),
});
const publishSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('committed'), version_id: id }),
  z.object({
    status: z.literal('pending'),
    lease: id,
    lease_until: z.iso.datetime({ offset: true }),
    assets: z.array(content.extend({
      kind,
      content_type: mime,
      object_key: z.string(),
      verified_key: z.string(),
    })).min(1).max(2),
  }),
]);
const cleanupSchema = z.object({ kind: z.enum(['upload', 'publish']), id, token: id, keys: z.string().array().max(2) })
  .nullable();

type RpcName =
  | 'r2_reserve_upload'
  | 'r2_get_upload'
  | 'r2_finalize_upload'
  | 'r2_prepare_publish'
  | 'r2_commit_publish'
  | 'r2_claim_cleanup'
  | 'r2_finish_cleanup';
type RpcInput = Record<string, string | number | null>;

interface Dependencies {
  authenticate(token: string): Promise<string | null>;
  rpc(name: RpcName, input: RpcInput): Promise<unknown>;
  storage: StorageAdapter;
  allowedOrigins: ReadonlySet<string>;
}

export class RpcError extends Error {
  constructor(readonly code: string) {
    super('Storage database request failed');
  }
}

async function parseRequest(request: Request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json') || !request.body) return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(8192);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > buffer.length) return null;
      buffer.set(value, size);
      size += value.length;
    }
    return operation.safeParse(JSON.parse(new TextDecoder().decode(buffer.subarray(0, size))));
  } catch {
    return null;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function createStorageHandler({ authenticate, rpc, storage, allowedOrigins }: Dependencies) {
  return async (request: Request) => {
    const origin = request.headers.get('origin');
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
    const json = (value: unknown, status = 200) => Response.json(value, { status, headers });
    const fail = (status: number, code: string) => json({ code }, status);
    if (origin) {
      if (!allowedOrigins.has(origin)) return fail(403, 'ORIGIN_DENIED');
      headers.set('Access-Control-Allow-Origin', origin);
    }
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'authorization, apikey, content-type, x-client-info');
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED');

    try {
      const bearer = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
      if (!bearer) return fail(401, 'AUTH_REQUIRED');
      const actor = await authenticate(bearer);
      if (!actor) return fail(401, 'AUTH_REQUIRED');
      const input = await parseRequest(request);
      if (!input?.success) return fail(400, 'INVALID_REQUEST');
      const body = input.data;
      const call = (name: RpcName, args: RpcInput = {}) => rpc(name, { ...args, p_actor_id: actor });
      const lookup = async (uploadId: string) =>
        intentSchema.parse(await call('r2_get_upload', { p_upload_id: uploadId }));
      const finalize = async (intent: z.infer<typeof intentSchema>, bytes: Uint8Array<ArrayBuffer>) => {
        if (bytes.length !== intent.expected_bytes) throw new InvalidImage('Upload size does not match reservation');
        const asset = await inspectImage(bytes, intent.content_type, intent.kind);
        await storeOnce(storage, 'private', intent.verified_key, bytes, intent.content_type);
        const verified = await storage.validateObject('private', intent.verified_key);
        if (verified.size !== asset.file_size || verified.contentType !== intent.content_type ||
          await sha256(await storage.download('private', intent.verified_key, asset.file_size)) !== asset.sha256) {
          throw new Error('Verified copy failed integrity check');
        }
        await call('r2_finalize_upload', {
          p_upload_id: intent.id,
          p_bytes: asset.file_size,
          p_width: asset.width,
          p_height: asset.height,
          p_sha256: asset.sha256,
        });
        return { uploadId: intent.id, asset };
      };

      switch (body.action) {
        case 'requestUpload': {
          const intent = intentSchema.parse(
            await call('r2_reserve_upload', {
              p_version_id: body.versionId,
              p_kind: body.kind,
              p_content_type: body.contentType,
              p_bytes: body.expectedBytes,
            }),
          );
          return json({
            uploadId: intent.id,
            upload: await storage.createPresignedUploadUrl(intent.incoming_key, intent.content_type, intent.expected_bytes),
          });
        }
        case 'finalizeUpload': {
          const intent = await lookup(body.uploadId);
          if (intent.status === 'verified') return json({ uploadId: intent.id, asset: intent.asset });
          const info = await storage.validateObject('private', intent.incoming_key);
          if (info.size !== intent.expected_bytes || info.contentType !== intent.content_type) {
            throw new InvalidImage('Upload does not match reservation');
          }
          return json(
            await finalize(intent, await storage.download('private', intent.incoming_key, byteLimit(intent.kind))),
          );
        }
        case 'previewDraft': {
          const intent = await lookup(body.uploadId);
          if (intent.status !== 'verified' || !intent.asset) return fail(409, 'DRAFT_NOT_VERIFIED');
          return json({ download: await storage.createPresignedDownloadUrl(intent.verified_key) });
        }
        case 'generateThumbnail': {
          const source = await lookup(body.uploadId);
          if (source.status !== 'verified' || source.kind !== 'overlay' || !source.asset) {
            return fail(409, 'OVERLAY_REQUIRED');
          }
          const bytes = await storage.download('private', source.verified_key, byteLimit('overlay'));
          if (await sha256(bytes) !== source.asset.sha256) {
            throw new InvalidImage('Overlay no longer matches its checksum');
          }
          const thumbnail = thumbnailFromOverlay(bytes);
          const intent = intentSchema.parse(
            await call('r2_reserve_upload', {
              p_version_id: source.version_id,
              p_kind: 'thumbnail',
              p_content_type: 'image/png',
              p_bytes: thumbnail.length,
            }),
          );
          return json(await finalize(intent, thumbnail));
        }
        case 'publish': {
          const attempt = publishSchema.parse(
            await call('r2_prepare_publish', {
              p_frame_id: body.frameId,
              p_version_id: body.versionId,
              p_request_id: body.requestId,
              p_thumbnail_id: body.thumbnailId,
              p_overlay_id: body.overlayId ?? null,
            }),
          );
          if (attempt.status === 'committed') return json({ versionId: attempt.version_id });
          for (const asset of attempt.assets) {
            if (Date.parse(attempt.lease_until) - Date.now() < 40_000) return fail(409, 'PUBLISH_LEASE_EXPIRING');
            const bytes = await storage.download('private', asset.verified_key, byteLimit(asset.kind));
            if (bytes.length !== asset.file_size || await sha256(bytes) !== asset.sha256) {
              throw new InvalidImage('Verified asset no longer matches its checksum');
            }
            await storage.publishAsset(asset.object_key, bytes, asset.content_type);
          }
          const versionId = id.parse(
            await call('r2_commit_publish', { p_request_id: body.requestId, p_lease: attempt.lease }),
          );
          return json({ versionId });
        }
        case 'cleanup': {
          const item = cleanupSchema.parse(await call('r2_claim_cleanup'));
          if (!item) return json({ processed: false });
          for (const key of item.keys) await storage.deleteObject(item.kind === 'upload' ? 'private' : 'public', key);
          const processed = z.boolean().parse(
            await call('r2_finish_cleanup', { p_kind: item.kind, p_id: item.id, p_token: item.token }),
          );
          return json({ processed });
        }
      }
    } catch (error) {
      if (error instanceof InvalidImage) return fail(422, 'INVALID_IMAGE');
      if (error instanceof StorageMissing) return fail(404, 'OBJECT_NOT_FOUND');
      if (error instanceof StorageConflict) return fail(409, 'OBJECT_CONFLICT');
      if (error instanceof RpcError) {
        switch (error.code) {
          case '42501':
            return fail(403, 'FORBIDDEN');
          case 'PT404':
            return fail(404, 'NOT_FOUND');
          case '23505':
            return fail(409, 'REQUEST_CONFLICT');
          case 'PT429':
            return fail(429, 'UPLOAD_QUOTA');
          case '22023':
          case '23514':
            return fail(422, 'INVALID_DRAFT');
        }
      }
      return fail(503, 'STORAGE_UNAVAILABLE');
    }
  };
}
