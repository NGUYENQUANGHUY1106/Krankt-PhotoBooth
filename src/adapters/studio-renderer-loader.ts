import * as renderer from './studio-renderer';

// Keep the Skia dependency in Metro's initial native bundle.
export async function loadStudioRenderer() {
  return renderer;
}
