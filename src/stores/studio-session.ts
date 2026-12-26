import { createStore } from 'zustand/vanilla';
import { layouts } from '../features/catalog/catalog-data';
import type { FrameSnapshot, LayoutId } from '../features/catalog/catalog-data';
import { defaultPhotoEdit } from '../types/studio-edit';
import type { ColorEdit, PhotoEdit } from '../types/studio-edit';
import type { History, Resources } from '../features/decoration/document';

export type Facing = 'front' | 'back';
export type TimerSeconds = 3 | 5 | 10;
type Capture = { uri: string; width: number; height: number };
export type SlotPhoto = Readonly<Capture & {
  capturedAt?: number;
  slotIndex: number;
  facing: Facing;
  orientation: 'portrait' | 'landscape' | 'square';
}>;
type Phase = 'idle' | 'permission_pending' | 'starting' | 'ready' | 'countdown' | 'capturing' | 'review' | 'error';

function validCapture(photo: Capture | undefined): photo is Capture {
  return Boolean(photo && /^(file:|blob:|data:image\/)/.test(photo.uri) &&
    Number.isSafeInteger(photo.width) && Number.isSafeInteger(photo.height) && photo.width > 0 && photo.height > 0);
}

export function hasCompletePhotos(layout: LayoutId, captures: readonly SlotPhoto[]) {
  const count = layouts[layout].count;
  if (captures.length !== count) return false;
  for (let slot = 0; slot < count; slot++) {
    const photo = captures[slot];
    if (!validCapture(photo) || photo.slotIndex !== slot) return false;
  }
  return true;
}

export type StudioSession = {
  decoration: Resources & { history?: History };
  layout?: LayoutId;
  frame?: FrameSnapshot;
  captures: readonly SlotPhoto[];
  retakeSlot?: number;
  confirmedPhotos?: readonly SlotPhoto[];
  edits: Readonly<Partial<Record<number, PhotoEdit>>>;
  captureColor: ColorEdit;
  setCaptureColor(color: ColorEdit): void;
  colorAll(color: ColorEdit): void;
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
  prepareRetake(slot: number): boolean;
  cancelRetake(): void;
  confirmReview(captures: readonly SlotPhoto[]): boolean;
  updateEdit(slot: number, change: Partial<PhotoEdit>): void;
  selectEditorFrame(captures: readonly SlotPhoto[], frame?: FrameSnapshot): boolean;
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
    const releaseAll = () => {
      const { decoration, captures } = get();
      decoration.images.clear();
      decoration.frames.clear();
      decoration.history = undefined;
      decoration.recent = undefined;
      for (const photo of captures) release(photo.uri);
    };
    const discard = (photo: Capture | undefined) => {
      if (photo?.uri && !get().captures.some((item) => item.uri === photo.uri)) release(photo.uri);
    };
    function nextSlot({ layout, retakeSlot, captures }: StudioSession) {
      if (!layout) return undefined;
      return retakeSlot ?? Array.from({ length: layouts[layout].count }, (_, index) => index)
        .find((index) => !captures.some((photo) => photo.slotIndex === index && validCapture(photo)));
    }

    return {
      decoration: { frames: new Map(), images: new Map() },
      captures: [], edits: {}, captureColor: defaultPhotoEdit, phase: 'idle', message: '', cameraId: 0, cameraPending: false,
      setCaptureColor: (captureColor) => set({ captureColor }),
      colorAll({ filter, amount }) {
        const { captures, confirmedPhotos, edits } = get();
        if (captures !== confirmedPhotos) return;
        set({ edits: Object.fromEntries(captures.map(({ slotIndex }) =>
          [slotIndex, { flip: edits[slotIndex]?.flip ?? false, filter, amount }])) });
      },
      canSwitch: false, facing: 'front', seconds: 3, deadline: null,
      chooseLayout(layout, confirmed) {
        return get().layout === layout || get().chooseSetup(layout, undefined, confirmed);
      },
      chooseSetup(layout, frame, confirmed) {
        if (frame && (frame.layout !== layout || frame.slots.length !== layouts[layout].count ||
          frame.slots.some((slot, index) => slot.slot_index !== index))) return false;
        if (get().captures.length && !confirmed) return false;
        releaseAll();
        if(frame)get().decoration.frames.set(frame.frameVersionId,frame);
        set({ ...resetCamera(), layout, frame, captures: [], edits: {}, captureColor: defaultPhotoEdit,
          retakeSlot: undefined, confirmedPhotos: undefined });
        return true;
      },
      prepareRetake(slot) {
        const { layout, retakeSlot } = get();
        if (!layout || retakeSlot !== undefined || !Number.isInteger(slot) || slot < 0 || slot >= layouts[layout].count) return false;
        set({ ...resetCamera(), retakeSlot: slot, confirmedPhotos: undefined, captureColor: get().edits[slot] ?? defaultPhotoEdit });
        return true;
      },
      cancelRetake() {
        if (get().retakeSlot !== undefined) set({ ...resetCamera(), retakeSlot: undefined });
      },
      confirmReview(captures) {
        const current = get();
        if (!current.layout || current.retakeSlot !== undefined || current.captures !== captures ||
          !hasCompletePhotos(current.layout, captures)) return false;
        const {frame,decoration}=get();
        if(frame)decoration.frames.set(frame.frameVersionId,frame);
        set({ confirmedPhotos: captures });
        return true;
      },
      updateEdit(slot, change) {
        const { confirmedPhotos, captures, retakeSlot, edits } = get();
        if (captures !== confirmedPhotos || retakeSlot !== undefined || captures[slot]?.slotIndex !== slot) return;
        set({ edits: { ...edits, [slot]: { ...(edits[slot] ?? defaultPhotoEdit), ...change } } });
      },
      selectEditorFrame(captures, frame) {
        const current = get();
        if (!current.layout || current.retakeSlot !== undefined || current.captures !== captures ||
          current.confirmedPhotos !== captures || (frame && frame.layout !== current.layout)) return false;
        set({ frame });
        return true;
      },
      async openCamera(prepare) {
        const current = get();
        if (current.cameraPending || !['idle', 'error'].includes(current.phase) || nextSlot(current) === undefined) return;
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
        if (state.phase !== 'ready' || state.cameraPending || nextSlot(state) === undefined) return;
        set({ phase: 'countdown', deadline: now + state.seconds * 1000, message: '' });
      },
      async captureDue(now, take) {
        const state = get();
        if (state.phase !== 'countdown' || state.cameraPending || state.deadline === null || now() < state.deadline || !state.layout) return;
        const slotIndex = nextSlot(state);
        if (slotIndex === undefined) return;
        const retaking = state.retakeSlot !== undefined;
        set({ phase: 'capturing', cameraPending: true, deadline: null });
        let photo: Capture | undefined;
        try {
          photo = await take();
          if (get().cameraId !== state.cameraId) { discard(photo); return; }
          if (!validCapture(photo)) throw new Error('Invalid local camera capture');
          const orientation = photo.width === photo.height ? 'square' : photo.width > photo.height ? 'landscape' : 'portrait';
          const oldPhoto = state.captures.find((capture) => capture.slotIndex === slotIndex);
          const replacement = Object.freeze({ ...photo, orientation, slotIndex, facing: state.facing, capturedAt: Date.now() });
          const captures = [...state.captures.filter((capture) => capture.slotIndex !== slotIndex), replacement]
            .sort((a, b) => a.slotIndex - b.slotIndex);
          const finish = retaking || hasCompletePhotos(state.layout, captures);
          const edits = { ...get().edits };
          const { filter, amount } = state.captureColor;
          if (filter === 'original') delete edits[slotIndex];
          else edits[slotIndex] = { filter, amount, flip: false };
          set({ captures, edits, confirmedPhotos: undefined, retakeSlot: undefined, phase: finish ? 'review' : 'countdown',
            deadline: finish ? null : now() + state.seconds * 1000 });
          discard(oldPhoto);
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
        set({ ...resetCamera(), captures: [], edits: {}, retakeSlot: undefined, confirmedPhotos: undefined });
      },
      dispose() {
        releaseAll();
        switchingFrom = undefined;
        set({ ...resetCamera(), captures: [], edits: {}, captureColor: defaultPhotoEdit,
          retakeSlot: undefined, confirmedPhotos: undefined, frame: undefined, layout: undefined });
      },
    };
  });
}
