import { useEffect, useState } from 'react';
import { loadStudioRenderer } from '../../adapters/studio-renderer-loader';
import type { SlotPhoto, StudioSession } from '../../stores/studio-session';
import type { PhotoEdit } from '../../types/studio-edit';
import { intensity } from './engine';

type Preview = { original: SlotPhoto; edit: PhotoEdit; photo: SlotPhoto };

// One disposable preview per slot. A retake invalidates only the replaced photo.
export function useDisplayPhotos(photos: readonly SlotPhoto[], edits: StudioSession['edits']) {
  const [cache, setCache] = useState<Preview[]>([]);
  useEffect(() => {
    let active = true;
    const keep = cache.filter(({ original, edit }) => photos.includes(original) && edits[original.slotIndex] === edit);

    async function next() {
      for (const original of photos) {
        const edit = edits[original.slotIndex];
        if (!edit || (!edit.flip && !intensity(edit)) || keep.some((p) => p.original === original)) continue;
        let photo = original;
        try {
          const renderer = await loadStudioRenderer();
          if (!active) return;
          const tile = await renderer.prepareTile(original.uri, 720, false, edit.flip);
          if (!active) return;
          photo = { ...original, uri: renderer.tilePreview(tile, edit) };
        } catch {
          // Review's decoder handles unreadable originals. Keep the original available for retakes.
        }
        if (active) setCache([...keep, { original, edit, photo }]);
        return;
      }
    }
    void next().then(() => {
      if (active && !photos.length && cache.length) setCache([]);
    });
    return () => { active = false; };
  }, [cache, edits, photos]);
  return photos.map((p) => cache.find((entry) => entry.original === p && entry.edit === edits[p.slotIndex])?.photo ?? p);
}
