import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

async function removeChunks(key: string, index: string | null) {
  if (!index) return;
  const [version, count] = index.split(':');
  await Promise.all(Array.from({ length: Number(count) }, (_, part) =>
    SecureStore.deleteItemAsync(`${key}.${version}.${part}`)));
}

export const authStorage = {
  async getItem(key: string) {
    const index = await SecureStore.getItemAsync(key);
    if (!index) return null;
    const [version, count] = index.split(':');
    const chunks = await Promise.all(Array.from({ length: Number(count) }, (_, part) =>
      SecureStore.getItemAsync(`${key}.${version}.${part}`)));
    if (chunks.some((chunk) => chunk === null)) throw new Error('Incomplete secure session');
    return chunks.join('');
  },
  async setItem(key: string, value: string) {
    const previous = await SecureStore.getItemAsync(key);
    const version = Crypto.randomUUID();
    const points = Array.from(value);
    const count = Math.max(1, Math.ceil(points.length / 400));
    try {
      for (let part = 0; part < count; part++) {
        await SecureStore.setItemAsync(`${key}.${version}.${part}`, points.slice(part * 400, (part + 1) * 400).join(''));
      }
      await SecureStore.setItemAsync(key, `${version}:${count}`);
    } catch (error) {
      await removeChunks(key, `${version}:${count}`).catch(() => {});
      throw error;
    }
    await removeChunks(key, previous).catch(() => {});
  },
  async removeItem(key: string) {
    const previous = await SecureStore.getItemAsync(key);
    await SecureStore.deleteItemAsync(key);
    await removeChunks(key, previous);
  },
};

export function prepareAuthCrypto() {
  if (!globalThis.TextEncoder) {
    Object.defineProperty(globalThis, 'TextEncoder', { value: class {
      encode(value: string) {
        const parts = encodeURIComponent(value).match(/%[0-9A-F]{2}|./g) ?? [];
        return Uint8Array.from(parts, (part) => part.startsWith('%') ? parseInt(part.slice(1), 16) : part.charCodeAt(0));
      }
    } });
  }
  if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: {} });
  if (!globalThis.crypto.getRandomValues) {
    Object.defineProperty(globalThis.crypto, 'getRandomValues', { value: Crypto.getRandomValues });
  }
  if (!globalThis.crypto.subtle) {
    // Supabase Auth uses this operation to generate the S256 PKCE challenge.
    Object.defineProperty(globalThis.crypto, 'subtle', { value: {
      digest: (algorithm: string, data: Uint8Array) => {
        if (algorithm !== 'SHA-256') throw new Error('Unsupported auth digest');
        return Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, Uint8Array.from(data));
      },
    } });
  }
}
