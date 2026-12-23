import { useEffect, useState } from 'react';
import { loadStudioRenderer } from '../../adapters/studio-renderer-loader';
import type { EditorFilter } from '../../types/studio-edit';

export function useThumbnails(source?: string) {
  const [failed, setFailed] = useState<string>();
  const [sample, setSample] = useState<{
    source: string;
    get: (id: EditorFilter, amount?: number) => string;
  }>();
  useEffect(() => {
    if (!source) return;
    let active = true;
    const cache = new Map<EditorFilter, string>();
    async function prepare(uri: string) {
      const renderer = await loadStudioRenderer();
      if (!active) return;
      const tile = await renderer.prepareTile(uri, 112, true);
      if (!active) return;
      setSample({ source: uri, get(id, amount = 1) {
        if (amount !== 1) return renderer.tilePreview(tile, { filter: id, amount });
        const cached = cache.get(id);
        if (cached) return cached;
        const result = renderer.tilePreview(tile, { filter: id });
        if (cache.size >= 36) cache.delete(cache.keys().next().value!);
        cache.set(id, result);
        return result;
      } });
    }
    void prepare(source).catch(() => { if (active) setFailed(source); });
    return () => { active = false; cache.clear(); };
  }, [source]);
  return { failed: Boolean(source && failed === source && sample?.source !== source), get: sample?.source === source ? sample?.get : undefined };
}
