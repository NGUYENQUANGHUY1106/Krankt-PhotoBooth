import { Image } from 'expo-image';
import type { Tables } from '../types/database';

type CatalogVersion = Pick<Tables<'frame_versions'>, 'id' | 'frame_id' | 'thumbnail_path' | 'overlay_path'>;
type Asset = Pick<Tables<'frame_version_assets'>, 'kind' | 'object_key' | 'sha256' | 'content_type' | 'frame_version_id'>;

export interface FrameImageSources {
  provider: 'r2' | 'supabase';
  thumbnail: { uri: string; cacheKey: string };
  overlay: { uri: string; cacheKey: string } | null;
}

const extensions = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as const;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

function safeOrigin(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const locallyAllowed = ['localhost', '127.0.0.1', '[::1]', '10.0.2.2'].includes(url.hostname);
    return url.origin === value.replace(/\/$/, '') && (url.protocol === 'https:' || (url.protocol === 'http:' && locallyAllowed))
      ? url.origin : null;
  } catch {
    return null;
  }
}

export function resolveFrameImages(version: CatalogVersion, assets: readonly Asset[], config: {
  supabaseUrl?: string;
  r2PublicOrigin?: string;
  preferLegacy?: boolean;
}) {
  if (!uuid.test(version.id) || !uuid.test(version.frame_id)) return null;
  const root = `${version.frame_id}/${version.id}`;
  const legacyOrigin = safeOrigin(config.supabaseUrl);
  const r2Origin = safeOrigin(config.r2PublicOrigin ?? process.env.EXPO_PUBLIC_R2_PUBLIC_BASE_URL);
  const legacyPrefix = `${legacyOrigin}/storage/v1/object/public/frame-public`;
  const legacyThumbnail = Object.values(extensions).some((extension) => version.thumbnail_path === `${root}/thumbnail.${extension}`);
  const validLegacyOverlay = version.overlay_path === null || version.overlay_path === `${root}/overlay.png`;
  const legacy: FrameImageSources | null = legacyOrigin && legacyThumbnail && validLegacyOverlay ? {
    provider: 'supabase',
    thumbnail: { uri: `${legacyPrefix}/${version.thumbnail_path}`, cacheKey: `supabase/${version.thumbnail_path}` },
    overlay: version.overlay_path ? { uri: `${legacyPrefix}/${version.overlay_path}`, cacheKey: `supabase/${version.overlay_path}` } : null,
  } : null;

  let r2: FrameImageSources | null = null;
  if (r2Origin && assets.length > 0 && assets.length <= 2 &&
      assets.every((asset) => asset.frame_version_id === version.id && /^[a-f0-9]{64}$/.test(asset.sha256))) {
    const thumbnail = assets.find((asset) => asset.kind === 'thumbnail');
    const overlay = assets.find((asset) => asset.kind === 'overlay');
    const extension = thumbnail && extensions[thumbnail.content_type as keyof typeof extensions];
    if (thumbnail && extension && thumbnail.object_key === `thumbnails/${root}/${thumbnail.sha256}.${extension}` &&
        (!overlay || (overlay.content_type === 'image/png' && overlay.object_key === `frames/${root}/${overlay.sha256}.png`)) &&
        assets.length === (overlay ? 2 : 1) && (!legacy || Boolean(legacy.overlay) === Boolean(overlay))) {
      r2 = {
        provider: 'r2',
        thumbnail: { uri: `${r2Origin}/${thumbnail.object_key}`, cacheKey: thumbnail.object_key },
        overlay: overlay ? { uri: `${r2Origin}/${overlay.object_key}`, cacheKey: overlay.object_key } : null,
      };
    }
  }

  const primary = config.preferLegacy ? legacy ?? r2 : r2 ?? legacy;
  if (!primary) return null;
  return { versionId: version.id, primary, fallback: primary.provider === 'r2' ? legacy : r2 };
}

export async function prefetchFrameThumbnails(images: readonly FrameImageSources[]) {
  const urls = [...new Set(images.map(({ thumbnail }) => thumbnail.uri))].slice(0, 4);
  for (let start = 0; start < urls.length; start += 2) {
    await Promise.allSettled(urls.slice(start, start + 2).map((url) => Image.prefetch(url, 'memory-disk')));
  }
}
