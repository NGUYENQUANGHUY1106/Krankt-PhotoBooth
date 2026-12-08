import { Image } from 'expo-image';
import { prefetchFrameThumbnails, resolveFrameImages } from '../../src/lib/frame-images';

jest.mock('expo-image', () => ({ Image: { prefetch: jest.fn() } }));

const frameId = '10000000-0000-4000-8000-000000000001';
const versionId = '20000000-0000-4000-8000-000000000001';
const root = `${frameId}/${versionId}`;
const version = { id: versionId, frame_id: frameId, thumbnail_path: `${root}/thumbnail.png`, overlay_path: `${root}/overlay.png` };
const thumbnail = {
  frame_version_id: versionId, kind: 'thumbnail', content_type: 'image/png', sha256: 'a'.repeat(64),
  object_key: `thumbnails/${root}/${'a'.repeat(64)}.png`,
};
const overlay = {
  frame_version_id: versionId, kind: 'overlay', content_type: 'image/png', sha256: 'b'.repeat(64),
  object_key: `frames/${root}/${'b'.repeat(64)}.png`,
};
const config = { supabaseUrl: 'http://127.0.0.1:56321', r2PublicOrigin: 'https://assets.example.test' };

test('resolves an entire verified manifest with matching legacy assets available for fallback', () => {
  const images = resolveFrameImages(version, [thumbnail, overlay], config);
  expect(images?.primary).toMatchObject({ provider: 'r2', thumbnail: { uri: `${config.r2PublicOrigin}/${thumbnail.object_key}` } });
  expect(images?.fallback?.overlay?.uri).toBe(`${config.supabaseUrl}/storage/v1/object/public/frame-public/${version.overlay_path}`);
  expect(resolveFrameImages(version, [thumbnail, overlay], { ...config, preferLegacy: true })?.primary.provider).toBe('supabase');
  expect(resolveFrameImages(version, [thumbnail], config)?.primary.provider).toBe('supabase');
});

test('rejects unexpected origins, object keys and version IDs and supports R2-only versions', () => {
  const onlyR2 = { ...version, thumbnail_path: null, overlay_path: null };
  expect(resolveFrameImages(onlyR2, [thumbnail, overlay], config)?.fallback).toBeNull();
  expect(resolveFrameImages(onlyR2, [{ ...thumbnail, object_key: 'drafts/private.png' }], config)).toBeNull();
  expect(resolveFrameImages(onlyR2, [{ ...thumbnail, frame_version_id: frameId }], config)).toBeNull();
  expect(resolveFrameImages(onlyR2, [thumbnail], { ...config, r2PublicOrigin: 'https://assets.example.test/path' })).toBeNull();
});

test('prefetches at most four unique thumbnails in pairs', async () => {
  const templates = resolveFrameImages(version, [thumbnail, overlay], config)!.primary;
  const prefetch = jest.mocked(Image.prefetch);
  const complete: ((result: boolean) => void)[] = [];
  prefetch.mockImplementation(() => new Promise((resolve) => complete.push(resolve)));
  const images = [1, 1, 2, 3, 4, 5].map((index) => ({
    ...templates, thumbnail: { ...templates.thumbnail, uri: `${templates.thumbnail.uri}?fixture=${index}` },
  }));
  const loading = prefetchFrameThumbnails(images);
  expect(prefetch).toHaveBeenCalledTimes(2);
  complete[0](true);
  complete[1](false);
  await Promise.resolve();
  await Promise.resolve();
  expect(prefetch).toHaveBeenCalledTimes(4);
  expect(prefetch).toHaveBeenLastCalledWith(images[4].thumbnail.uri, 'memory-disk');
  complete[2](true);
  complete[3](true);
  await loading;
});
