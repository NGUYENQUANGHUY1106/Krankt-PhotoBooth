import { createStore } from 'zustand/vanilla';
import { layouts } from '../features/catalog/catalog-data';
import type { FrameSnapshot, LayoutId } from '../features/catalog/catalog-data';

export type Facing = 'front' | 'back';
export type TimerSeconds = 3 | 5 | 10;
type Capture = { uri: string; width: number; height: number };
export type SlotPhoto = Readonly<Capture & {
  slotIndex: number;
  facing: Facing;
  orientation: 'portrait' | 'landscape' | 'square';
}>;
type Phase = 'idle' | 'permission_pending' | 'starting' | 'ready' | 'countdown' | 'capturing' | 'review' | 'error';

export type StudioSession = {
  layout?: LayoutId;
  frame?: FrameSnapshot;
  captures: readonly SlotPhoto[];
  phase: Phase;
  message: string;
  cameraId: number;
  cameraPending: boolean;
  canSwitch: boolean;
  facing: Facing;
  seconds: TimerSeconds;
  deadline: number | null;
  chooseLayout(layout: LayoutId, confirmed?: boolean): boolean;
  chooseSetup(layout: LayoutId, frame?: FrameSnapshot, confirmed?: boolean): boolean;
  openCamera(prepare: () => Promise<boolean>): Promise<void>;
  cameraReady(id: number): void;
  cameraFailed(id: number, tryRear?: boolean): void;
  switchCamera(): void;
  setTimer(seconds: TimerSeconds): void;
  start(now: number): void;
  captureDue(now: () => number, take: () => Promise<Capture | undefined>): Promise<void>;
  suspend(): void;
  restart(): void;
  dispose(): void;
};

export function createStudioSession(release: (uri: string) => void = () => {}) {
  return createStore<StudioSession>((set, get) => {
    let switchingFrom: Facing | undefined;
    const resetCamera = () => ({
      cameraId: get().cameraId + 1, phase: 'idle' as const, deadline: null, message: '',
    });
    const releaseAll = () => { for (const photo of get().captures) release(photo.uri); };
    const discard = (photo: Capture | undefined) => {
      if (photo?.uri && !get().captures.some((item) => item.uri === photo.uri)) release(photo.uri);
    };

    return {
      captures: [], phase: 'idle', message: '', cameraId: 0, cameraPending: false,
      canSwitch: false, facing: 'front', seconds: 3, deadline: null,
      chooseLayout(layout, confirmed) {
        return get().layout === layout || get().chooseSetup(layout, undefined, confirmed);
      },
      chooseSetup(layout, frame, confirmed) {
        if (frame && (frame.layout !== layout || frame.slots.length !== layouts[layout].count ||
          frame.slots.some((slot, index) => slot.slot_index !== index))) return false;
        if (get().captures.length && !confirmed) return false;
        releaseAll();
        set({ ...resetCamera(), layout, frame, captures: [] });
        return true;
      },
      async openCamera(prepare) {
        const current = get();
        if (!current.layout || current.cameraPending || !['idle', 'error'].includes(current.phase) ||
          current.captures.length >= layouts[current.layout].count) return;
        const id = current.cameraId + 1;
        switchingFrom = undefined;
        set({ cameraId: id, phase: 'permission_pending', cameraPending: true, message: '' });
        try {
          const canSwitch = await prepare();
          if (get().cameraId === id) set({ phase: 'starting', canSwitch });
        } catch (error) {
          if (get().cameraId === id) set({
            phase: 'error', message: error instanceof Error ? error.message : 'Không mở được camera.',
          });
        } finally {
          set({ cameraPending: false });
        }
      },
      cameraReady(id) {
        const state = get();
        if (state.cameraId !== id || state.phase !== 'starting') return;
        switchingFrom = undefined;
        set({ phase: 'ready' });
      },
      cameraFailed(id, tryRear) {
        const state = get();
        if (state.cameraId !== id || !['starting', 'ready', 'countdown', 'capturing'].includes(state.phase)) return;
        if (switchingFrom) {
          const facing = switchingFrom;
          switchingFrom = undefined;
          set({ cameraId: id + 1, phase: 'starting', facing, canSwitch: false, message: 'Camera còn lại không khả dụng.' });
        } else if (tryRear && state.phase === 'starting' && state.facing === 'front' && state.canSwitch) {
          set({ cameraId: id + 1, facing: 'back', canSwitch: false });
        } else {
          set({ ...resetCamera(), phase: 'error', message: 'Camera không khả dụng hoặc đang bận. Kiểm tra quyền rồi thử lại.' });
        }
      },
      switchCamera() {
        const state = get();
        if (!state.canSwitch || state.phase !== 'ready' || state.cameraPending) return;
        switchingFrom = state.facing;
        set({ cameraId: state.cameraId + 1, phase: 'starting', facing: state.facing === 'front' ? 'back' : 'front', message: '' });
      },
      setTimer(seconds) {
        if (get().phase === 'idle' || get().phase === 'ready' || get().phase === 'error') set({ seconds });
      },
      start(now) {
        const state = get();
        if (state.phase !== 'ready' || state.cameraPending || !state.layout ||
          state.captures.length >= layouts[state.layout].count) return;
        set({ phase: 'countdown', deadline: now + state.seconds * 1000, message: '' });
      },
      async captureDue(now, take) {
        const state = get();
        if (state.phase !== 'countdown' || state.cameraPending || state.deadline === null || now() < state.deadline || !state.layout) return;
        set({ phase: 'capturing', cameraPending: true, deadline: null });
        let photo: Capture | undefined;
        try {
          photo = await take();
          if (get().cameraId !== state.cameraId) { discard(photo); return; }
          if (!photo || !/^(file:|blob:|data:image\/)/.test(photo.uri) ||
            !Number.isSafeInteger(photo.width) || !Number.isSafeInteger(photo.height) || photo.width < 1 || photo.height < 1) {
            throw new Error('Invalid local camera capture');
          }
          const orientation = photo.width === photo.height ? 'square' : photo.width > photo.height ? 'landscape' : 'portrait';
          const captures = [...state.captures, Object.freeze({
            ...photo, orientation, slotIndex: state.captures.length, facing: state.facing,
          })];
          const complete = captures.length === layouts[state.layout].count;
          set({ captures, phase: complete ? 'review' : 'countdown', deadline: complete ? null : now() + state.seconds * 1000 });
        } catch {
          discard(photo);
          if (get().cameraId === state.cameraId) set({
            ...resetCamera(), phase: 'error', message: 'Không chụp được ảnh. Các ảnh đã chụp vẫn được giữ để thử lại.',
          });
        } finally {
          set({ cameraPending: false });
        }
      },
      suspend() {
        switchingFrom = undefined;
        set(resetCamera());
      },
      restart() {
        releaseAll();
        switchingFrom = undefined;
        set({ ...resetCamera(), captures: [] });
      },
      dispose() {
        releaseAll();
        switchingFrom = undefined;
        set({ ...resetCamera(), captures: [], frame: undefined, layout: undefined });
      },
    };
  });
}
