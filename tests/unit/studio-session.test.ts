import { layouts } from '../../src/features/catalog/catalog-data';
import type { FrameSnapshot, LayoutId } from '../../src/features/catalog/catalog-data';
import { createStudioSession } from '../../src/stores/studio-session';
import type { TimerSeconds } from '../../src/stores/studio-session';

function makeFrame(layout: LayoutId): FrameSnapshot {
  const { count, width, height } = layouts[layout];
  return {
    frameId: 'demo', frameVersionId: 'demo-' + layout, layout, name: 'Demo', width, height, backgroundColor: '#FFFFFF',
    slots: Array.from({ length: count }, (_, slot_index) => ({ slot_index, x: 0, y: slot_index / count, w: 1, h: 1 / count })),
    images: { primary: { provider: 'r2', thumbnail: { uri: 'https://example.test/demo.png', cacheKey: 'demo' }, overlay: null }, fallback: null },
    overlayBytes: () => null,
  };
}
function photo(id: number) { return { uri: `file:///session-${id}.jpg`, width: 800, height: 600 }; }
function readyFrame(layout: LayoutId, release = jest.fn()) {
  const studio = createStudioSession(release);
  const get = studio.getState;
  get().chooseSetup(layout, makeFrame(layout));
  return { get, release };
}
async function ready(get: ReturnType<typeof readyFrame>['get']) {
  await get().openCamera(async () => true);
  get().cameraReady(get().cameraId);
}
const cases: [LayoutId, TimerSeconds][] = [['two', 3], ['three', 5], ['four', 10], ['six', 3]];

test('frameless capture keeps its layout and protects completed photos from an unconfirmed setup change', async () => {
  const { get, release } = readyFrame('two');
  expect(get().chooseSetup('three', makeFrame('two'))).toBe(false);
  expect(get().chooseSetup('two')).toBe(true);
  expect(get().frame).toBeUndefined();
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(1));
  expect(get().chooseSetup('two', makeFrame('two'))).toBe(false);
  await get().captureDue(() => 6000, async () => photo(2));
  expect(get()).toMatchObject({ layout: 'two', phase: 'review' });
  expect(get().captures.map((capture) => capture.slotIndex)).toEqual([0, 1]);
  expect(release).not.toHaveBeenCalled();
});

test.each(cases)('captures %s sequentially with %d seconds per frame', async (layout, duration) => {
  const { get, release } = readyFrame(layout);
  await ready(get);
  let picture = 0;
  const take = jest.fn(async () => photo(++picture));
  let time = 40;
  const now = () => time;
  get().setTimer(duration);
  get().start(time);
  get().start(time + 50);
  expect(get().deadline).toBe(time + duration * 1000);
  for (let index = 0; index < layouts[layout].count; index++) {
    time = get().deadline! - 1;
    await get().captureDue(now, take);
    expect(take).toHaveBeenCalledTimes(index);
    time += 1;
    await Promise.all([get().captureDue(now, take), get().captureDue(now, take)]);
    expect(take).toHaveBeenCalledTimes(index + 1);
    expect(get().captures[index]).toMatchObject({ slotIndex: index, facing: 'front', orientation: 'landscape' });
    expect(release).not.toHaveBeenCalled();
  }
  expect(get().phase).toBe('review');
  get().dispose();
  expect(release).toHaveBeenCalledTimes(layouts[layout].count);
});

test('cancel/background during capture discards late file and leaves completed slots for retry', async () => {
  const { get, release } = readyFrame('three');
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(1));
  let finish!: (result: ReturnType<typeof photo>) => void;
  const late = get().captureDue(() => 6000, () => new Promise((resolve) => { finish = resolve; }));
  get().suspend();
  await get().openCamera(async () => true);
  expect(get().phase).toBe('idle');
  finish(photo(2));
  await late;
  expect(get().captures.map((item) => item.uri)).toEqual([photo(1).uri]);
  expect(release).toHaveBeenCalledWith(photo(2).uri);
  await ready(get);
  get().start(9000);
  await get().captureDue(() => 12000, async () => { throw new Error('capture stopped'); });
  expect(get().phase).toBe('error');
  expect(get().captures).toHaveLength(1);
});

test('stale permission and stale onCameraReady cannot reopen a canceled camera', async () => {
  const { get } = readyFrame('two');
  let allow!: (switchable: boolean) => void;
  const request = get().openCamera(() => new Promise((resolve) => { allow = resolve; }));
  const stale = get().cameraId;
  get().suspend();
  allow(true);
  await request;
  get().cameraReady(stale);
  expect(get().phase).toBe('idle');
  await get().openCamera(async () => { throw new Error('permission denied'); });
  expect(get()).toMatchObject({ phase: 'error', message: 'permission denied' });
  await ready(get);
  get().switchCamera();
  expect(get().facing).toBe('back');
  get().cameraFailed(get().cameraId);
  get().cameraReady(get().cameraId);
  expect(get()).toMatchObject({ phase: 'ready', facing: 'front', canSwitch: false });
});

test('layout reset releases owned images only after confirmation', async () => {
  const { get, release } = readyFrame('two');
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(1));
  expect(get().chooseLayout('six')).toBe(false);
  expect(release).not.toHaveBeenCalled();
  expect(get().chooseLayout('six', true)).toBe(true);
  expect(release).toHaveBeenCalledWith(photo(1).uri);
  expect(get()).toMatchObject({ layout: 'six', captures: [], phase: 'idle' });
});

test('retake commits exactly one slot only for the current run, and requires a fresh review confirmation', async () => {
  const { get, release } = readyFrame('two');
  expect(get().confirmReview([])).toBe(false);
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(1));
  expect(get().confirmReview(get().captures)).toBe(false);
  await get().captureDue(() => 6000, async () => photo(2));
  const original = get().captures;
  expect(get().confirmReview(original)).toBe(true);
  expect(get().prepareRetake(2)).toBe(false);
  expect(get().prepareRetake(1)).toBe(true);
  expect(get().prepareRetake(0)).toBe(false);
  expect(get().confirmReview(original)).toBe(false);
  await ready(get);
  get().start(0);
  let done!: (result: ReturnType<typeof photo>) => void;
  const late = get().captureDue(() => 3000, () => new Promise((resolve) => { done = resolve; }));
  get().cancelRetake();
  done(photo(3));
  await late;
  expect(get().captures).toBe(original);
  expect(release.mock.calls).toEqual([[photo(3).uri]]);

  expect(get().prepareRetake(1)).toBe(true);
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => ({ ...photo(4), width: 0 }));
  expect(get()).toMatchObject({ captures: original, phase: 'error', retakeSlot: 1 });
  expect(release.mock.calls).toEqual([[photo(3).uri], [photo(4).uri]]);

  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(5));
  expect(get().captures[0]).toBe(original[0]);
  expect(get().captures[1]).toMatchObject({ ...photo(5), slotIndex: 1 });
  expect(get()).toMatchObject({ phase: 'review', retakeSlot: undefined, confirmedPhotos: undefined });
  expect(release.mock.calls).toEqual([[photo(3).uri], [photo(4).uri], [photo(2).uri]]);
  expect(get().confirmReview(original)).toBe(false);
  expect(get().confirmReview(get().captures)).toBe(true);
});

test('editor keeps originals when changing the compatible frame and resets only the new retake slot', async () => {
  const { get, release } = readyFrame('two');
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(1));
  await get().captureDue(() => 6000, async () => photo(2));
  const captured = get().captures;
  expect(get().selectEditorFrame(captured)).toBe(false);
  expect(get().confirmReview(captured)).toBe(true);
  get().updateEdit(0, { filter: 'warm' });
  get().updateEdit(1, { flip: true });
  expect(get().selectEditorFrame(captured, makeFrame('three'))).toBe(false);
  expect(get().selectEditorFrame(captured)).toBe(true);
  expect(get().captures).toBe(captured);
  expect(release).not.toHaveBeenCalled();

  expect(get().prepareRetake(1)).toBe(true);
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(3));
  expect(get().edits).toEqual({ 0: { filter: 'warm', flip: false } });
  expect(get().selectEditorFrame(captured, makeFrame('two'))).toBe(false);
  expect(release).toHaveBeenCalledWith(photo(2).uri);
});

test('shutter freezes the selected color, retakes reuse it, apply-all preserves flips and originals', async () => {
  const { get } = readyFrame('two');
  await ready(get);
  get().start(0);
  get().setCaptureColor({ filter: 'seoul-cream', amount: 0.45 });
  await get().captureDue(() => 3000, async () => {
    get().setCaptureColor({ filter: 'pop-poster', amount: 1 });
    return photo(1);
  });
  await get().captureDue(() => 6000, async () => photo(2));
  expect(get().edits[0]).toMatchObject({ filter: 'seoul-cream', amount: 0.45 });
  expect(get().edits[1]?.filter).toBe('pop-poster');
  get().prepareRetake(0);
  expect(get().captureColor.filter).toBe('seoul-cream');
  get().setCaptureColor({ filter: 'mono' });
  get().cancelRetake();
  get().prepareRetake(0);
  await ready(get);
  get().start(0);
  await get().captureDue(() => 3000, async () => photo(3));
  expect(get().edits[0]?.amount).toBe(0.45);
  const original = get().captures;
  get().confirmReview(original);
  get().updateEdit(0, { flip: true });
  get().colorAll({ filter: 'milk-tea', amount: 0.8 });
  expect(get().edits[0]).toEqual({ flip: true, filter: 'milk-tea', amount: 0.8 });
  expect(get().edits[1]?.filter).toBe('milk-tea');
  expect(get().captures).toBe(original);
  get().dispose();
  expect(get().edits).toEqual({});
});
