import type { SupabaseClient } from '@supabase/supabase-js';
import { fetch } from 'expo/fetch';
import { z } from 'zod';
import { resolveFrameImages } from '../../lib/frame-images';
import type { Database } from '../../types/database';

export const layoutIds = ['two', 'three', 'four', 'six'] as const;
export const layoutIdSchema = z.enum(layoutIds);
export type LayoutId = z.infer<typeof layoutIdSchema>;
export const layouts = {
  two: { count: 2, label: 'Duo', width: 1600, height: 2400 },
  three: { count: 3, label: 'Dải 3 ảnh', width: 800, height: 2400 },
  four: { count: 4, label: 'Dải 4 ảnh', width: 800, height: 2400 },
  six: { count: 6, label: 'Lưới 6 ảnh', width: 1600, height: 2400 },
} as const;
const category = z.object({ id: z.uuid(), name: z.string().min(1), slug: z.string().min(1) });
const asset = z.object({
  frame_version_id: z.uuid(), kind: z.enum(['thumbnail', 'overlay']), object_key: z.string(),
  content_type: z.string(), sha256: z.string(),
});
const frame = z.object({
  id: z.uuid(), name: z.string().min(1), layout_id: layoutIdSchema, published_version_id: z.uuid(),
  category,
  version: z.object({
    id: z.uuid(), frame_id: z.uuid(), width: z.number().int().positive(), height: z.number().int().positive(),
    background_color: z.string().regex(/^#[0-9a-f]{6}$/i), thumbnail_path: z.string().nullable(),
    overlay_path: z.string().nullable(), assets: z.array(asset).optional(),
  }),
});
export const slotSchema = z.object({
  slot_index: z.number().int().nonnegative(), x: z.number().min(0).max(1), y: z.number().min(0).max(1),
  w: z.number().gt(0).max(1), h: z.number().gt(0).max(1),
});

const baseSelect = 'id,name,layout_id,published_version_id,category:categories!inner(id,name,slug),layout:layouts!inner(enabled),version:frame_versions!frames_published_version!inner(';
const versionFields = 'id,frame_id,width,height,background_color,thumbnail_path,overlay_path';
const manifestFields = ',assets:frame_version_assets(frame_version_id,kind,object_key,content_type,sha256)';
type Client = SupabaseClient<Database>;
type Filters = { layout?: LayoutId; category?: string; search?: string; page: number; size?: number; id?: string };
export const defaultPageSize = 24;

export class CatalogError extends Error {
  constructor(readonly retryable: boolean) { super('Catalog data unavailable'); }
}

export function catalogFilters(input: Filters) {
  return {
    ...input,
    // Keep client text out of PostgREST filter syntax.
    search: (input.search ?? '').replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80),
    page: Number.isSafeInteger(input.page) ? Math.max(0, Math.min(input.page, 10000)) : 0,
    size: Number.isSafeInteger(input.size) ? Math.max(1, Math.min(input.size!, 50)) : defaultPageSize,
  };
}

export async function readCategories(client: Client, signal: AbortSignal) {
  const { data, error } = await client.from('categories').select('id,name,slug')
    .eq('is_active', true).order('sort_order').order('id').abortSignal(signal);
  if (error) throw new CatalogError(!error.code);
  return z.array(category).parse(data);
}

export function validateSlots(value: unknown, layout: LayoutId) {
  const slots = z.array(slotSchema).safeParse(value);
  if (!slots.success || slots.data.length !== layouts[layout].count) throw new CatalogError(false);
  const epsilon = 1e-9;
  for (const [i, a] of slots.data.entries()) {
    if (a.slot_index !== i || a.x + a.w > 1 + epsilon || a.y + a.h > 1 + epsilon ||
      slots.data.slice(0, i).some((b) => a.x < b.x + b.w - epsilon && a.x + a.w > b.x + epsilon &&
        a.y < b.y + b.h - epsilon && a.y + a.h > b.y + epsilon)) throw new CatalogError(false);
  }
  return slots.data;
}

export async function readFrames(client: Client, input: Filters, signal: AbortSignal) {
  const filter = catalogFilters(input);
  function query(manifest: boolean) {
    let request = client.from('frames').select(baseSelect + versionFields + (manifest ? manifestFields : '') + ')', { count: 'exact' })
      .eq('status', 'published').eq('category.is_active', true).eq('layout.enabled', true).not('version.published_at', 'is', null)
      .order('name').order('id');
    if (filter.layout) request = request.eq('layout_id', filter.layout);
    if (filter.category) request = request.eq('category.slug', filter.category);
    if (filter.id) request = request.eq('id', filter.id);
    if (filter.search) request = request.or(`name.ilike.*${filter.search}*,slug.ilike.*${filter.search}*`);
    return request.range(filter.page * filter.size, (filter.page + 1) * filter.size - 1).abortSignal(signal);
  }

  let response = await query(true);
  // A legacy deployment can predate the manifest relationship.
  if (response.error?.code === 'PGRST200' && response.error.message.includes('frame_version_assets')) response = await query(false);
  if (response.error) throw new CatalogError(response.status === 0 || response.status >= 500);

  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const rows = z.array(frame).parse(response.data).map((item) => {
    if (item.version.id !== item.published_version_id || item.version.frame_id !== item.id) throw new CatalogError(false);
    return { ...item, images: resolveFrameImages(item.version, item.version.assets ?? [], { supabaseUrl: url }) };
  });
  return { rows, hasMore: (response.count ?? 0) > (filter.page + 1) * filter.size };
}

export type CatalogFrame = Awaited<ReturnType<typeof readFrames>>['rows'][number];

async function loadOverlay(uri: string, width: number, height: number, signal: AbortSignal) {
  const response = await fetch(uri, { signal });
  if (!response.ok || !response.body) throw new CatalogError(true);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 5 * 1024 * 1024) throw new CatalogError(false);
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  const header = new DataView(bytes.buffer);
  if (size < 24 || header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a ||
    header.getUint32(12) !== 0x49484452 || header.getUint32(16) !== width ||
    header.getUint32(20) !== height) throw new CatalogError(false);
  return bytes;
}

export async function readSnapshot(client: Client, selected: CatalogFrame, layout: LayoutId, signal: AbortSignal) {
  const { rows: [fresh] } = await readFrames(client, { id: selected.id, page: 0, size: 1, layout }, signal);
  if (!fresh?.images || fresh.version.id !== selected.version.id ||
    fresh.version.width !== layouts[layout].width || fresh.version.height !== layouts[layout].height) throw new CatalogError(false);
  const { data, error } = await client.from('frame_slots').select('slot_index,x,y,w,h')
    .eq('frame_version_id', fresh.version.id).order('slot_index').abortSignal(signal);
  if (error) throw new CatalogError(!error.code);
  const slots = validateSlots(data, layout).map((slot) => Object.freeze(slot));
  const sources = fresh.images;
  const primaryOverlay = sources.primary.overlay;
  const fallbackOverlay = sources.fallback?.overlay;
  const overlay = primaryOverlay ? await loadOverlay(primaryOverlay.uri, fresh.version.width, fresh.version.height, signal)
    .catch((error: unknown) => {
      if (!fallbackOverlay || signal.aborted) throw error;
      return loadOverlay(fallbackOverlay.uri, fresh.version.width, fresh.version.height, signal);
    }) : null;
  const freezeSource = (source: NonNullable<typeof sources.fallback>) => Object.freeze({
    ...source, thumbnail: Object.freeze({ ...source.thumbnail }),
    overlay: source.overlay && Object.freeze({ ...source.overlay }),
  });
  return Object.freeze({
    frameId: fresh.id, frameVersionId: fresh.version.id, layout, name: fresh.name,
    width: fresh.version.width, height: fresh.version.height, backgroundColor: fresh.version.background_color,
    overlayBytes: () => overlay?.slice() ?? null,
    slots: Object.freeze(slots), images: Object.freeze({
      primary: freezeSource(sources.primary), fallback: sources.fallback && freezeSource(sources.fallback),
    }),
  });
}

export type FrameSnapshot = Awaited<ReturnType<typeof readSnapshot>>;
