const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const ts = require('typescript');

async function main() {
  const skiaPath = path.resolve('node_modules/@shopify/react-native-skia/lib/commonjs/skia');
  global.CanvasKit = await require('canvaskit-wasm/bin/full/canvaskit')();
  const { Skia } = require(skiaPath + '/Skia.web');
  const { ClipOp } = require(skiaPath + '/types/Canvas');
  const { ImageFormat } = require(skiaPath + '/types/Image/Image');
  const { AlphaType } = require(skiaPath + '/types/Image/ImageFactory');
  const { ColorType } = require(skiaPath + '/types/Image/ColorType');
  const originalLoad = Module._load;
  const originalExtension = Module._extensions['.ts'];
  let renderer, helpers, applyColor;
  try {
    Module._load = function load(name, ...args) {
      return name === '@shopify/react-native-skia' ? { Skia, ClipOp, ImageFormat, AlphaType, ColorType } : originalLoad.call(this, name, ...args);
    };
    Module._extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, filename);
    renderer = require('../../src/adapters/studio-renderer.ts');
    helpers = require('../../src/adapters/render-skia.ts');
    ({ applyColor } = require('../../src/features/filters/engine.ts'));
  } finally {
    Module._load = originalLoad;
    if (originalExtension) Module._extensions['.ts'] = originalExtension;
    else delete Module._extensions['.ts'];
  }

  const dataUri = (bytes, mime) => `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;
  function graphic(width, height, areas, format = ImageFormat.PNG) {
    const surface = helpers.makeSurface(width, height);
    const paint = Skia.Paint();
    try {
      const canvas = surface.getCanvas();
      canvas.clear(Skia.Color('transparent'));
      for (const [bounds, color] of areas) {
        paint.setColor(Skia.Color(color));
        canvas.drawRect(Skia.XYWHRect(...bounds), paint);
      }
      surface.flush();
      const snapshot = surface.makeImageSnapshot();
      try { return snapshot.encodeToBytes(format, 100); }
      finally { snapshot.dispose(); }
    } finally { paint.dispose(); surface.dispose(); }
  }
  function colors(bytes, points) {
    const image = helpers.decodeImage(bytes);
    try {
      return points.map(([x, y]) => Array.from(image.readPixels(x, y, { ...image.getImageInfo(), width: 1, height: 1 })));
    } finally {
      image.dispose();
    }
  }
  function almost(actual, expected, tolerance = 2) {
    assert.equal(actual.length, expected.length);
    actual.forEach((channel, i) => assert.ok(Math.abs(channel - expected[i]) <= tolerance, `Pixel ${actual} != ${expected}`));
  }

  const red = [200, 30, 40, 255];
  const blue = [25, 70, 190, 255];
  const green = [24, 158, 68, 255];
  const paper = [255, 253, 249, 255];
  const pink = [223, 30, 99, 255];
  const striped = [[[0, 0, 40, 40], '#C81E28'], [[40, 0, 40, 40], '#1946BE']];
  const first = dataUri(graphic(80, 40, striped), 'image/png');
  const second = dataUri(graphic(60, 90, [[[0, 0, 60, 90], '#189E44']]), 'image/png');
  const overlay = graphic(1600, 2400, [[[80, 2100, 160, 120], '#DF1E63']]);
  const scene = {
    width: 1600, height: 2400, backgroundColor: '#FFFDF9', overlay,
    photos: [
      { uri: first, destination: { x: 80, y: 80, width: 640, height: 640 }, filter: 'original', flip: false },
      { uri: second, destination: { x: 80, y: 1000, width: 640, height: 800 }, filter: 'original', flip: false },
    ],
  };
  const points = [[160, 400], [640, 400], [220, 1400], [40, 400], [160, 2160], [640, 2160]];
  const png = await renderer.renderStudioExport(scene, 'png');
  assert.deepEqual([png.width, png.height, png.mime], [1600, 2400, 'image/png']);
  colors(png.bytes, points).forEach((value, i) => almost(value, [red, blue, green, paper, pink, paper][i]));
  const edited = { ...scene, photos: [{ ...scene.photos[0], filter: 'mono', flip: true }, scene.photos[1]] };
  const output = await renderer.renderStudioExport(edited, 'png');
  const previewUri = await renderer.renderStudioPreview(edited);
  const previewBytes = Buffer.from(previewUri.split(',')[1], 'base64');
  const outputColors = colors(output.bytes, points);
  colors(previewBytes, points.map(([x, y]) => [x / 4, y / 4])).forEach((value, i) => almost(value, outputColors[i]));
  const grayBlue = Math.round(0.2126 * blue[0] + 0.7152 * blue[1] + 0.0722 * blue[2]);
  const grayRed = Math.round(0.2126 * red[0] + 0.7152 * red[1] + 0.0722 * red[2]);
  outputColors.forEach((value, i) => almost(value,
    [[grayBlue, grayBlue, grayBlue, 255], [grayRed, grayRed, grayRed, 255], green, paper, pink, paper][i]));
  const jpg = await renderer.renderStudioExport(edited, 'jpg');
  assert.deepEqual([jpg.width, jpg.height, jpg.mime], [1600, 2400, 'image/jpeg']);
  const reduced = await renderer.renderStudioExport(edited, 'jpg', undefined, 0.5);
  assert.deepEqual([reduced.width, reduced.height, reduced.mime], [800, 1200, 'image/jpeg']);
  const strip = { ...scene, width: 800, overlay: null, photos: [...scene.photos,
    { ...scene.photos[1], destination: { x: 80, y: 780, width: 640, height: 150 } }] };
  const stripFile = await renderer.renderStudioExport(strip, 'png');
  assert.deepEqual([stripFile.width, stripFile.height], [800, 2400]);

  const jpeg = graphic(80, 40, striped, ImageFormat.JPEG);
  const exif6 = Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000', 'hex');
  const rotatedJpeg = Buffer.concat([jpeg.subarray(0, 2), exif6, jpeg.subarray(2)]);
  const rotated = { ...scene, photos: [{ ...scene.photos[0], uri: dataUri(rotatedJpeg, 'image/jpeg') }, scene.photos[1]] };
  const rotatedOutput = await renderer.renderStudioExport(rotated, 'png');
  const [top, bottom] = colors(rotatedOutput.bytes, [[400, 200], [400, 600]]);
  almost(top, red, 6);
  almost(bottom, blue, 6);

  const differentlyFiltered = [];
  for (const filter of ['warm', 'cool', 'vintage']) {
    const result = await renderer.renderStudioPreview({ ...scene, photos: [{ ...scene.photos[0], filter }, scene.photos[1]] });
    differentlyFiltered.push(colors(Buffer.from(result.split(',')[1], 'base64'), [[40, 100]])[0].join(','));
  }
  assert.equal(new Set(differentlyFiltered).size, 3);
  assert.ok(differentlyFiltered.every((pixel) => pixel !== red.join(',')));
  for (const amount of [0, 0.5, 1]) {
    const edit = { filter: 'blueprint', amount };
    const tinted = { ...scene, photos: [{ ...scene.photos[0], ...edit, flip: true }, scene.photos[1]] };
    const expected = [blue, red].map((pixel) => {
      const rgba = Uint8Array.from(pixel);
      applyColor(rgba, edit);
      return Array.from(rgba);
    }).concat([green, paper, pink, paper]);
    const uri = await renderer.renderStudioPreview(tinted);
    colors(Buffer.from(uri.split(',')[1], 'base64'), points.map(([x,y]) => [x/4,y/4]))
      .forEach((pixel, i) => almost(pixel, expected[i], 1));
    for (const format of ['png', 'jpg']) {
      const file = await renderer.renderStudioExport(tinted, format);
      colors(file.bytes, points).forEach((pixel, i) => almost(pixel, expected[i], format === 'png' ? 1 : 5));
    }
  }
  console.log('PASS Blueprint 0/50/100%, single application, flipped slot, untouched second slot, overlay and PNG/JPG.');
  await assert.rejects(renderer.renderStudioPreview({ ...scene, overlay: new Uint8Array([0, 1]) }));
  await assert.rejects(renderer.renderStudioPreview(scene, AbortSignal.abort()));
  console.log('PASS CanvasKit pixels for cover, clip, flip, 5 presets, overlay, opaque background, EXIF rotation, preview/export parity, PNG/JPG, corrupt overlay and cancellation.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
