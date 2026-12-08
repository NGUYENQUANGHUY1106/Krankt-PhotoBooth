import { Buffer } from 'node:buffer';
import { decode as decodeWebp, getWebpInfo, parseRiff } from '@stacksjs/ts-webp';
import jpeg from 'jpeg-js';
// @deno-types="npm:@types/pngjs@6.0.5"
import { PNG } from 'pngjs';
import { InvalidImage, sha256 } from './object-contract.ts';

export type ImageKind = 'overlay' | 'thumbnail';
export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

export function byteLimit(kind: ImageKind) {
  return kind === 'overlay' ? 5 * 1024 * 1024 : 500 * 1024;
}

function dimensions(width: number, height: number) {
  if (
    !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
    width > 4096 || height > 4096 || width * height > 8_388_608
  ) throw new InvalidImage('Image dimensions exceed decode limits');
}

function decodePng(bytes: Uint8Array<ArrayBuffer>) {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    buffer.length < 45 || !buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
    buffer.readUInt32BE(8) !== 13 || buffer.toString('ascii', 12, 16) !== 'IHDR'
  ) throw new InvalidImage('Invalid PNG header');
  dimensions(buffer.readUInt32BE(16), buffer.readUInt32BE(20));
  if (buffer[24] > 8) throw new InvalidImage('PNG channel depth is unsupported');
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const size = buffer.readUInt32BE(offset);
    const chunk = buffer.toString('ascii', offset + 4, offset + 8);
    offset += size + 12;
    if (offset > buffer.length || ['acTL', 'fcTL', 'fdAT'].includes(chunk)) break;
    if (chunk === 'IEND' && size === 0 && offset === buffer.length) return PNG.sync.read(buffer, { checkCRC: true });
  }
  throw new InvalidImage('PNG is incomplete or animated');
}

function decodeStaticWebp(bytes: Uint8Array<ArrayBuffer>) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 20 || view.getUint32(4, true) + 8 !== bytes.length) throw new InvalidImage('Invalid WebP length');
  const chunks = parseRiff(bytes);
  const payloads = chunks.filter(({ fourCC }) => fourCC === 'VP8 ' || fourCC === 'VP8L');
  if (
    payloads.length !== 1 ||
    chunks.some(({ data, size, fourCC }) => data.length !== size || ['ANIM', 'ANMF'].includes(fourCC)) ||
    chunks.reduce((size, chunk) => size + 8 + chunk.size + (chunk.size & 1), 12) !== bytes.length
  ) {
    throw new InvalidImage('WebP must contain one complete static image');
  }
  const image = getWebpInfo(payloads);
  const canvas = getWebpInfo(chunks);
  dimensions(image.width, image.height);
  if (canvas.hasAnimation || canvas.width !== image.width || canvas.height !== image.height) {
    throw new InvalidImage('Invalid WebP canvas');
  }
  return decodeWebp(bytes);
}

function decode(bytes: Uint8Array<ArrayBuffer>, mime: ImageMime) {
  try {
    if (mime === 'image/png') return decodePng(bytes);
    if (mime === 'image/webp') return decodeStaticWebp(bytes);
    const end = bytes.length - 2;
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[end] !== 0xff || bytes[end + 1] !== 0xd9) {
      throw new InvalidImage('Invalid JPEG markers');
    }
    return jpeg.decode(bytes, {
      useTArray: true,
      tolerantDecoding: false,
      maxResolutionInMP: 8.388608,
      maxMemoryUsageInMB: 96,
    });
  } catch (error) {
    if (error instanceof InvalidImage) throw error;
    throw new InvalidImage('Image could not be decoded');
  }
}

export async function inspectImage(bytes: Uint8Array<ArrayBuffer>, mime: ImageMime, kind: ImageKind) {
  if (!bytes.length || bytes.length > byteLimit(kind) || (kind === 'overlay' && mime !== 'image/png')) {
    throw new InvalidImage('Image format or byte size is invalid');
  }
  const { width, height, data } = decode(bytes, mime);
  dimensions(width, height);
  if (data.length !== width * height * 4) throw new InvalidImage('Image pixel buffer is incomplete');
  if (kind === 'overlay' && !data.some((component, index) => index % 4 === 3 && component !== 255)) {
    throw new InvalidImage('An overlay must contain transparent pixels');
  }
  return { width, height, file_size: bytes.length, sha256: await sha256(bytes) };
}

export function thumbnailFromOverlay(bytes: Uint8Array<ArrayBuffer>) {
  const source = decode(bytes, 'image/png');
  const scale = Math.min(1, 320 / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const thumbnail = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sourceY = Math.min(source.height - 1, Math.floor((y + 0.5) * source.height / height));
      const sourceX = Math.min(source.width - 1, Math.floor((x + 0.5) * source.width / width));
      const start = (sourceY * source.width + sourceX) * 4;
      thumbnail.data.set(source.data.subarray(start, start + 4), (y * width + x) * 4);
    }
  }
  return new Uint8Array(PNG.sync.write(thumbnail));
}
