const { createHash } = require('node:crypto');
const { existsSync, readFileSync, readdirSync } = require('node:fs');
const { extname, relative, resolve, sep } = require('node:path');

const root = resolve(__dirname, '..');
const imageTypes = new Set(['avif', 'bmp', 'gif', 'heic', 'heif', 'ico', 'jpeg', 'jpg', 'png', 'svg', 'webp']);
const artwork = ['design/stitch/media/hero-desktop.jpg', 'design/stitch/media/hero-mobile.jpg'];
const frameworkImages = ['node_modules/expo-router/assets', 'node_modules/react-native/Libraries/LogBox/UI/LogBoxImages'];

function filesUnder(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => resolve(entry.parentPath, entry.name));
}

function isImage(file) {
  return imageTypes.has(extname(file).slice(1).toLowerCase());
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function exportedImages(output) {
  const images = new Set(filesUnder(output).filter(isImage));
  const nativeManifest = JSON.parse(readFileSync(resolve(output, 'metadata.json'), 'utf8'));
  for (const { assets = [] } of Object.values(nativeManifest.fileMetadata ?? {})) {
    for (const asset of assets) {
      if (!imageTypes.has(asset.ext.toLowerCase())) continue;
      const path = resolve(output, asset.path.replaceAll('\\', '/'));
      if (!path.startsWith(output + sep)) throw new Error('Expo asset points outside the export directory');
      images.add(path);
    }
  }
  return images;
}

const outputDirs = process.argv.slice(2).map((output) => resolve(output));
if (outputDirs.length === 0) {
  process.stderr.write('Pass the Web or native production Expo export directory.\n');
  process.exit(1);
}

const approved = new Set(artwork.map((file) => sha256(resolve(root, file))));
for (const directory of frameworkImages.map((path) => resolve(root, path))) {
  if (existsSync(directory)) {
    for (const file of filesUnder(directory).filter(isImage)) approved.add(sha256(file));
  }
}
const fixtureHashes = filesUnder(resolve(root, 'supabase/fixtures/frame-public')).filter(isImage).map(sha256);

for (const output of outputDirs) {
  for (const file of exportedImages(output)) {
    if (!approved.has(sha256(file))) {
      process.stderr.write(`Unexpected bundled image: ${relative(output, file)}\n`);
      process.exitCode = 1;
    }
  }
  const jsFiles = filesUnder(resolve(output, '_expo/static/js')).filter((file) => ['.js', '.hbc'].includes(extname(file)));
  if (jsFiles.length === 0) throw new Error('Expo export has no JavaScript bundles');
  for (const file of jsFiles) {
    const body = readFileSync(file, 'utf8');
    if (fixtureHashes.some((hash) => body.includes(hash))) {
      process.stderr.write(`Test fixture hash found in bundle: ${relative(output, file)}\n`);
      process.exitCode = 1;
    }
  }
  if (!process.exitCode) process.stdout.write(`Production image audit passed: ${relative(root, output)}\n`);
}
