import { create } from 'zustand';
import { authStorage } from '../../adapters/auth-storage';
import type { EditorFilter } from '../../types/studio-edit';
import { remember, validList } from './catalog';

type Preferences = { favorites: EditorFilter[]; recent: EditorFilter[] };
const key = 'krankt.filters.v1';
let pending: Promise<void> | undefined;
export const usePreferences = create<Preferences & { transient: boolean }>(() => ({
  favorites: [], recent: [], transient: false,
}));

export function loadPreferences() {
  if (!pending) pending = (async () => {
    try {
      const stored = JSON.parse(await authStorage.getItem(key) ?? '{}');
      usePreferences.setState({ favorites: validList(stored.favorites), recent: validList(stored.recent).slice(0, 12) });
    } catch { usePreferences.setState({ transient: true }); }
  })();
  return pending;
}

export function mark(id: EditorFilter, favorite = false) {
  pending = loadPreferences().then(async () => {
    const current = usePreferences.getState();
    const favorites = !favorite ? current.favorites : current.favorites.includes(id)
      ? current.favorites.filter((item) => item !== id) : [...current.favorites, id];
    const recent = favorite ? current.recent : remember(current.recent, id);
    usePreferences.setState({ favorites, recent });
    try {
      await authStorage.setItem(key, JSON.stringify({ favorites, recent }));
    } catch { usePreferences.setState({ transient: true }); }
  });
}
