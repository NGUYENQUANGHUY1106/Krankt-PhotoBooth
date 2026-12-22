import { loadSkia } from './skia-loader';

export async function loadStudioRenderer() {
  await loadSkia();
  return import('./studio-renderer');
}
