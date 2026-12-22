const assert = require('node:assert/strict');

async function main() {
  const origin = process.argv[2] ?? 'http://localhost:8083';
  const metadata = await fetch(origin, {
    headers: { 'expo-platform': 'ios', 'expo-protocol-version': '0', accept: 'application/expo+json' },
  });
  assert.equal(metadata.status, 200);
  const url = new URL((await metadata.json()).launchAsset.url);
  assert.equal(url.searchParams.get('platform'), 'ios');
  assert.equal(url.searchParams.get('lazy'), 'true');
  const response = await fetch(url);
  assert.equal(response.status, 200);

  const bundle = await response.text();
  const modules = new Map();
  for (const [, id, dependencies, filename] of bundle.matchAll(/^\},\s*(\d+),\s*(\[[^\r\n]*?\]),\s*"([^"]+)"\);/gm)) {
    modules.set(filename, { id: Number(id), dependencies: JSON.parse(dependencies) });
  }
  const loader = modules.get('src/adapters/studio-renderer-loader.ts');
  const renderer = modules.get('src/adapters/studio-renderer.ts');
  const shared = modules.get('src/adapters/render-skia.ts');
  const skiaIds = new Set([...modules]
    .filter(([name]) => name.includes('node_modules/@shopify/react-native-skia/'))
    .map(([, value]) => value.id));
  assert.ok(loader && renderer && shared && skiaIds.size > 0, 'The initial iOS bundle must register the native renderer and Skia.');
  assert.ok(loader.dependencies.includes(renderer.id), 'The native loader must depend on the registered renderer.');
  assert.ok(renderer.dependencies.includes(shared.id), 'The renderer must depend on the registered shared Skia adapter.');
  assert.ok(renderer.dependencies.some((id) => skiaIds.has(id)), 'The Skia import must resolve to a registered module.');
  console.log('PASS Expo Go iOS initial bundle registers the Studio renderer and its Skia dependency with lazy bundling enabled.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
