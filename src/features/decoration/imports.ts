// Reject oversized bitmaps from the file header before asking Skia to allocate a surface.
// Decode again after this preflight. EXIF orientation is applied by the Skia decoder.
export const maxBytes = 10 * 1024 * 1024;
export function withinLimits(width: number, height: number) {
  return width > 0 && height > 0 && width <= 8192 && height <= 8192 && width * height <= 16000000;
}
export function validateImage(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const is = (s: string, offset = 0) => [...s].every((ch, i) => bytes[offset + i] === ch.charCodeAt(0));
  let w = 0,
    h = 0;
  if (bytes.length <= maxBytes && bytes.length >= 24) {
    if (is('\x89PNG\r\n\x1a\n') && is('IHDR', 12)) {
      w = view.getUint32(16);
      h = view.getUint32(20);
    } else if (is('\xff\xd8\xff')) {
      for (let i = 2; i + 8 < bytes.length && bytes[i] === 255; ) {
        const marker = bytes[i + 1];
        if (marker === 255) {
          i++;
          continue;
        }
        if (marker === 218 || marker === 217) break;
        if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker)) {
          h = view.getUint16(i + 5);
          w = view.getUint16(i + 7);
          break;
        }
        const len = view.getUint16(i + 2);
        if (len < 2) break;
        i += 2 + len;
      }
    } else if (is('RIFF') && is('WEBP', 8) && bytes.length >= 30) {
      if (is('VP8X', 12)) {
        w = 1 + (view.getUint32(24, true) & 0xffffff);
        h = 1 + (view.getUint32(26, true) >>> 8);
      } else if (is('VP8L', 12) && bytes[20] === 47) {
        const n = view.getUint32(21, true);
        w = 1 + (n & 16383);
        h = 1 + ((n >>> 14) & 16383);
      } else if (is('VP8 ', 12)) {
        w = view.getUint16(26, true) & 16383;
        h = view.getUint16(28, true) & 16383;
      }
    }
  }
  if (!withinLimits(w, h)) throw Error('Định dạng hoặc kích thước không hợp lệ.');
}
