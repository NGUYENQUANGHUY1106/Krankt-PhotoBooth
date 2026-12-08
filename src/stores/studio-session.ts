import { createStore } from 'zustand/vanilla';
import type { FrameSnapshot, LayoutId } from '../features/catalog/catalog-data';

export type StudioSession = {
  layout?: LayoutId;
  frame?: FrameSnapshot;
  captures: readonly string[];
  chooseLayout(layout: LayoutId, confirmed?: boolean): boolean;
  chooseFrame(frame: FrameSnapshot): boolean;
};

export function createStudioSession() {
  return createStore<StudioSession>((set, get) => ({
    captures: [],
    chooseLayout(layout, confirmed) {
      const current = get();
      if (current.layout === layout) return true;
      if (current.captures.length && !confirmed) return false;
      set({ layout, frame: undefined, captures: [] });
      return true;
    },
    chooseFrame(frame) {
      if (get().layout !== frame.layout) return false;
      set({ frame });
      return true;
    },
  }));
}
