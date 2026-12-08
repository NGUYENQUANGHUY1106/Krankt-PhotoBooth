export type Bucket = 'private' | 'public';

export interface SignedRequest {
  url: string;
  method: 'GET' | 'PUT';
  headers: Record<string, string>;
  expiresAt: string;
}

interface ObjectInfo {
  size: number;
  contentType: string;
}

export interface StorageAdapter {
  upload(bucket: Bucket, key: string, bytes: Uint8Array<ArrayBuffer>, contentType: string): Promise<void>;
  download(bucket: Bucket, key: string, maxBytes: number): Promise<Uint8Array<ArrayBuffer>>;
  validateObject(bucket: Bucket, key: string): Promise<ObjectInfo>;
  deleteObject(bucket: Bucket, key: string): Promise<void>;
  getPublicUrl(key: string): string;
  createPresignedUploadUrl(key: string, contentType: string, bytes: number): Promise<SignedRequest>;
  createPresignedDownloadUrl(key: string): Promise<SignedRequest>;
  publishAsset(key: string, bytes: Uint8Array<ArrayBuffer>, contentType: string): Promise<void>;
}

export class StorageConflict extends Error {}
export class StorageMissing extends Error {}
export class InvalidImage extends Error {}

export async function sha256(bytes: Uint8Array<ArrayBuffer>) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function readBytes(stream: ReadableStream<Uint8Array>, expectedSize: number, maxBytes: number) {
  if (!Number.isInteger(expectedSize) || expectedSize < 1 || expectedSize > maxBytes) {
    await stream.cancel();
    throw new InvalidImage('Object size is invalid');
  }
  const bytes = new Uint8Array(expectedSize);
  const reader = stream.getReader();
  try {
    let offset = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.length > expectedSize) throw new InvalidImage('Object exceeds its declared size');
      bytes.set(value, offset);
      offset += value.length;
    }
    if (offset !== expectedSize) throw new InvalidImage('Object is incomplete');
    return bytes;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function storeOnce(
  storage: StorageAdapter,
  bucket: Bucket,
  key: string,
  bytes: Uint8Array<ArrayBuffer>,
  mime: string,
) {
  try {
    await storage.upload(bucket, key, bytes, mime);
  } catch (error) {
    if (!(error instanceof StorageConflict)) throw error;
    const info = await storage.validateObject(bucket, key);
    if (
      info.size !== bytes.length || info.contentType !== mime ||
      await sha256(await storage.download(bucket, key, bytes.length)) !== await sha256(bytes)
    ) throw error;
  }
}
