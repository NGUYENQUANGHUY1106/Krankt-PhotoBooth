import { loadSkia } from '../../adapters/skia-loader';
export async function loadRenderer() {
  await loadSkia();
  return import('./render');
}
