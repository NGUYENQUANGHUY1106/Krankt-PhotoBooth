import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  type Bucket,
  readBytes,
  type SignedRequest,
  type StorageAdapter,
  StorageConflict,
  StorageMissing,
  storeOnce,
} from './object-contract.ts';

const uuid = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
const publicKey = new RegExp(
  `^(?:frames/${uuid}/${uuid}/[a-f0-9]{64}\\.png|thumbnails/${uuid}/${uuid}/[a-f0-9]{64}\\.(?:png|jpg|webp))$`,
);
const privateKey = new RegExp(`^drafts/(?:incoming|verified)/${uuid}/${uuid}/${uuid}\\.(?:png|jpg|webp)$`);

function validateKey(bucket: Bucket, key: string) {
  if (!(bucket === 'private' ? privateKey : publicKey).test(key)) throw new Error('Invalid object key');
}

interface R2Config {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  buckets: Record<Bucket, string>;
  publicOrigin: string;
}

export class R2Storage implements StorageAdapter {
  private readonly client: S3Client;

  constructor(private readonly config: R2Config) {
    if (config.buckets.public === config.buckets.private) throw new Error('Storage buckets must be distinct');
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: 'auto',
      forcePathStyle: true,
      maxAttempts: 2,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
      defaultUserAgentProvider: () => Promise.resolve([['app/frame-storage', '1']]),
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  private target(bucket: Bucket, key: string) {
    validateKey(bucket, key);
    return { Bucket: this.config.buckets[bucket], Key: key };
  }

  async upload(bucket: Bucket, key: string, bytes: Uint8Array<ArrayBuffer>, contentType: string) {
    try {
      await this.client.send(
        new PutObjectCommand({
          ...this.target(bucket, key),
          Body: bytes,
          ContentLength: bytes.length,
          ContentType: contentType,
          IfNoneMatch: '*',
          CacheControl: bucket === 'public' ? 'public, max-age=31536000, immutable' : 'private, no-store',
        }),
        { abortSignal: AbortSignal.timeout(15_000) },
      );
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 412) throw new StorageConflict();
      throw error;
    }
  }

  async download(bucket: Bucket, key: string, maxBytes: number) {
    try {
      const result = await this.client.send(new GetObjectCommand(this.target(bucket, key)), {
        abortSignal: AbortSignal.timeout(15_000),
      });
      if (!result.Body) throw new StorageMissing();
      return await readBytes(result.Body.transformToWebStream(), result.ContentLength ?? 0, maxBytes);
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) throw new StorageMissing();
      throw error;
    }
  }

  async validateObject(bucket: Bucket, key: string) {
    try {
      const result = await this.client.send(new HeadObjectCommand(this.target(bucket, key)), {
        abortSignal: AbortSignal.timeout(15_000),
      });
      return { size: result.ContentLength ?? 0, contentType: result.ContentType ?? '' };
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) throw new StorageMissing();
      throw error;
    }
  }

  async deleteObject(bucket: Bucket, key: string) {
    await this.client.send(new DeleteObjectCommand(this.target(bucket, key)), {
      abortSignal: AbortSignal.timeout(15_000),
    });
  }

  getPublicUrl(key: string) {
    validateKey('public', key);
    return new URL(`/${key}`, this.config.publicOrigin).href;
  }

  async createPresignedUploadUrl(key: string, contentType: string, bytes: number): Promise<SignedRequest> {
    if (!key.startsWith('drafts/incoming/')) throw new Error('Upload URL requires an incoming draft key');
    if (!Number.isSafeInteger(bytes) || bytes < 1) throw new Error('Upload URL requires an exact byte count');
    const signingDate = new Date();
    const url = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        ...this.target('private', key),
        ContentLength: bytes,
        ContentType: contentType,
        IfNoneMatch: '*',
      }),
      { expiresIn: 120, signingDate, signableHeaders: new Set(['content-length', 'content-type', 'if-none-match']) },
    );
    const signedHeaders = new URL(url).searchParams.get('X-Amz-SignedHeaders')?.split(';');
    if (!signedHeaders?.includes('content-length')) throw new Error('Upload signature does not bind the byte count');
    return {
      url,
      method: 'PUT',
      // The HTTP client calculates Content-Length from a fixed-size body.
      headers: { 'Content-Type': contentType, 'If-None-Match': '*' },
      expiresAt: new Date(signingDate.getTime() + 120_000).toISOString(),
    };
  }

  async createPresignedDownloadUrl(key: string): Promise<SignedRequest> {
    if (!key.startsWith('drafts/verified/')) throw new Error('Download URL requires a verified draft key');
    const signingDate = new Date();
    const url = await getSignedUrl(
      this.client,
      new GetObjectCommand({
        ...this.target('private', key),
        ResponseCacheControl: 'private, no-store',
      }),
      { expiresIn: 60, signingDate },
    );
    return { url, method: 'GET', headers: {}, expiresAt: new Date(signingDate.getTime() + 60_000).toISOString() };
  }

  publishAsset(key: string, bytes: Uint8Array<ArrayBuffer>, contentType: string) {
    return storeOnce(this, 'public', key, bytes, contentType);
  }
}
