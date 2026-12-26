const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const fs = require('node:fs');
const Module = require('node:module');
const { PNG } = require('pngjs');
const ts = require('typescript');
const { createHash } = require('node:crypto');

async function test() {
  global.CanvasKit = await require('canvaskit-wasm/bin/full/canvaskit')();
  const root = process.cwd() + '/node_modules/@shopify/react-native-skia/lib/commonjs/skia/';
  const lib = Object.assign(
    {},
    ...[
      'Skia.web',
      'types/Canvas',
      'types/Image/Image',
      'types/Image/ImageFactory',
      'types/Image/ColorType',
      'types/Paint',
      'types/ImageFilter',
    ].map((s) => require(root + s)),
  );
  const prev = Module._load;
  Module._load = function (n, ...args) {
    return n === '@shopify/react-native-skia' ? lib : prev.call(this, n, ...args);
  };
  Module._extensions['.ts'] = (m, f) =>
    m._compile(
      ts.transpileModule(fs.readFileSync(f, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
      }).outputText,
      f,
    );
  const { thumbnail, typeface, createRenderer } = require('../../src/features/decoration/render.ts');
  const { stickers, library, themes } = require('../../src/features/decoration/stickers.ts');
  const { drawStroke } = require('../../src/features/decoration/operations.ts');
  const { validateImage } = require('../../src/features/decoration/imports.ts');
  const { decodeImage } = require('../../src/adapters/render-skia.ts');
  const {
    createSheet,
    reflow,
    makeLayer,
    plane,
    boxes,
    pens,
    effects,
  } = require('../../src/features/decoration/document.ts');
  const { applyRecipe, recipes, trims, label } = require('../../src/features/decoration/styles.ts');
  Module._load = prev;
  assert.equal(library.size, 240);
  assert.equal(themes.length, 16);
  for (const group of themes) assert.equal(stickers.filter((s) => s.group === group).length, 15);
  const seen = new Set();
  const sheet = new PNG({ width: 128 * 15, height: 128 * 16 });
  const decode = (uri) => PNG.sync.read(Buffer.from(uri.split(',')[1], 'base64'));
  for (const [index, art] of stickers.entries()) {
    const tile = decode(thumbnail(art.id));
    assert.equal(tile.width / tile.height, art.ratio);
    const alpha = tile.data.filter((_, i) => i % 4 === 3);
    assert.ok(alpha.some((v) => v > 200) && alpha.some((v) => v === 0), art.name);
    assert.ok(!alpha.some((v, i) => v && (i < 128 || i >= 127 * 128 || i % 128 === 0 || i % 128 === 127)), art.name);
    const hash = createHash('sha256').update(tile.data).digest('hex');
    assert.ok(!seen.has(hash), art.name);
    seen.add(hash);
    PNG.bitblt(tile, sheet, 0, 0, 128, 128, (index % 15) * 128, Math.floor(index / 15) * 128);
  }
  fs.mkdirSync('.expo/editor', { recursive: true });
  fs.writeFileSync('.expo/editor/stickers.png', PNG.sync.write(sheet));
  console.log('PASS 240 distinct renders, names, alpha, padding and 16 families');
  const fonts = ['BeVietnamPro-Regular', 'PlayfairDisplay', 'Caveat', 'BeVietnamPro-SemiBold'].map((n) =>
    typeface(new Uint8Array(fs.readFileSync('assets/fonts/' + n + '.ttf'))),
  );
  const r = createRenderer(fonts);
  const assets = { frames: new Map(), images: new Map() };
  const raw = new PNG({ width: 160, height: 160 });
  for (let y = 0; y < 160; y++)
    for (let x = 0; x < 160; x++) raw.data.set([x < 80 ? 220 : 20, y < 80 ? 200 : 10, 110, 255], 4 * (x + y * 160));
  const uri = 'data:image/png;base64,' + PNG.sync.write(raw).toString('base64');
  const sources = Array.from({ length: 6 }, (_, slotIndex) => ({ uri, width: 160, height: 160, slotIndex }));
  const d = reflow(createSheet({ captures: sources, layout: 'six', edits: {} }), 'grid');
  d.layers = [makeLayer('A', { sticker: stickers[0].id })];
  const result = await r.render(d, sources, assets, { format: 'png' });
  assert.equal(result.width, 1600);
  assert.equal(result.height, 1600);
  fs.writeFileSync('.expo/editor/first.png', result.bytes);
  for (let i = 0; i < 8; i++) {
    const l = makeLayer('abc', {
      label: label('Đà Nẵng – Ảnh kỷ niệm của chúng mình\nNguyễn Thị Ánh đ ă ơ ư', i),
      w: 0.8,
    });
    await r.render({ ...d, layers: [l] }, sources, assets, { scale: 0.25 });
  }
  for (const [i] of recipes.entries()) await r.render(applyRecipe(d, i), sources, assets, { scale: 0.1 });
  assert.equal(new Set(trims.map((_, i) => thumbnail('', i))).size, 24);
  const pixel = (pic, x, y) => Array.from(pic.data.slice((x + y * pic.width) * 4, (x + y * pic.width) * 4 + 4));
  const preview = decode(await r.render(d, sources, assets));
  assert.ok(preview.data.equals(PNG.sync.read(Buffer.from(result.bytes)).data));
  const expected = [
    [220, 200, 110, 255],
    [20, 200, 110, 255],
    [220, 10, 110, 255],
    [20, 10, 110, 255],
  ];
  for (const [i, [x, y]] of [
    [65, 70],
    [770, 70],
    [65, 720],
    [595, 610],
  ].entries())
    assert.deepEqual(pixel(preview, x, y), expected[i]);
  const flipped = {
    ...d,
    placements: d.placements.map((p) => ({ ...p, crop: { ...p.crop, mirrorX: true, mirrorY: true } })),
  };
  assert.deepEqual(pixel(decode(await r.render(flipped, sources, assets)), 65, 70), expected[3]);
  const jpg = await r.render(d, sources, assets, { format: 'jpg' });
  const decoded = decodeImage(jpg.bytes);
  const pixels = decoded.readPixels(0, 0, {
    width: 1600,
    height: 1600,
    colorType: lib.ColorType.RGBA_8888,
    alphaType: lib.AlphaType.Unpremul,
  });
  decoded.dispose();
  const mae = pixels.reduce((sum, v, i) => sum + Math.abs(v - preview.data[i]), 0) / pixels.length;
  assert.ok(mae < 3);
  console.log('PASS reference PNG equal, corners, flip, JPEG MAE', mae.toFixed(3));
  const single = await r.render(d, sources, assets, { slot: 0, format: 'png' });
  assert.deepEqual([single.width, single.height], [737, 689]);
  assert.deepEqual(pixel(PNG.sync.read(Buffer.from(single.bytes)), 700, 660), expected[3]);
  const trans = { ...d, paper: { ...d.paper, pattern: 'Trong suốt' } };
  const clear = await r.render(trans, sources, assets, { format: 'png' });
  assert.equal(pixel(PNG.sync.read(Buffer.from(clear.bytes)), 0, 0)[3], 0);
  const paper = await r.render(trans, sources, assets, { format: 'jpg' });
  assert.equal(paper.mime, 'image/jpeg');
  const webp = await r.render(d, sources, assets, { format: 'webp', scale: 0.25 });
  assert.equal(webp.mime, 'image/webp');
  for (const file of [webp, clear, jpg]) validateImage(file.bytes);
  const rotated = Buffer.concat([
    jpg.bytes.subarray(0, 2),
    Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000', 'hex'),
    jpg.bytes.subarray(2),
  ]);
  validateImage(rotated);
  const exifPhoto = decodeImage(rotated);
  try {
    const corner = exifPhoto.readPixels(200, 92, {
      width: 1,
      height: 1,
      colorType: lib.ColorType.RGBA_8888,
      alphaType: lib.AlphaType.Unpremul,
    });
    expected[2].forEach((v, i) => assert.ok(Math.abs(corner[i] - v) < 6, 'EXIF orientation 6'));
  } finally {
    exifPhoto.dispose();
  }
  assert.throws(() => validateImage(new Uint8Array(100)));
  const huge = Buffer.from(clear.bytes);
  huge.writeUInt32BE(50000, 16);
  assert.throws(() => validateImage(huge));
  const uploaded = decode(thumbnail(stickers[0].id));
  assets.images.set('custom', PNG.sync.write(uploaded));
  const icon = decode(r.layerIcon(makeLayer('File', { image: 'custom' }), assets));
  assert.equal(icon.width, 88);
  assert.equal(pixel(icon, 0, 0)[3], 0);
  assert.ok(pixel(icon, 44, 44)[3] > 0);
  const withSticker = decode(
    await r.render(
      { ...d, layers: [makeLayer('File', { image: 'custom', x: 0.25, y: 0.25, w: 0.1, h: 0.1 })] },
      sources,
      assets,
    ),
  );
  assert.deepEqual(pixel(withSticker, 321, 321), pixel(preview, 321, 321));
  assert.notDeepEqual(pixel(withSticker, 400, 400), pixel(preview, 400, 400));
  console.log('PASS alpha, WebP and individual crop size');
  const marks = [
    { x: 160, y: 160 },
    { x: 200, y: 200 },
    { x: 250, y: 270 },
  ];
  for (const pen of pens.slice(0, -1)) {
    const brush = { pen, color: '#F41ABD', thickness: 26, opacity: 94 };
    const ink = drawStroke(d, brush, marks, 'test');
    const previewInk = decode(await r.render(ink, sources, assets, { scale: 0.25 }));
    assert.ok(!previewInk.data.equals(decode(await r.render(d, sources, assets, { scale: 0.25 })).data), pen);
    const rubbed = drawStroke(
      ink,
      { ...brush, pen: 'Tẩy', thickness: 90 },
      marks,
      'erase',
      ink.layers.at(-1),
      plane(d, undefined, boxes(d), sources),
    );
    const erasure = decode(await r.render(rubbed, sources, assets, { scale: 0.25 }));
    assert.deepEqual(pixel(erasure, 50, 50), expected[0], pen);
  }
  const colors = {
    ...d,
    placements: d.placements.map((p) => ({
      ...p,
      look: { filter: 'soft-linen', amount: 0.65, tune: Object.fromEntries(effects.map((key) => [key, 50])) },
    })),
  };
  const colored = decode(await r.render(colors, sources, assets));
  assert.notDeepEqual(pixel(colored, 68, 68), pixel(preview, 68, 68));
  for (const [x, y] of [
    [5, 5],
    [790, 790],
    [805, 812],
  ])
    assert.deepEqual(pixel(colored, x, y), pixel(preview, x, y));
  assert.ok(
    colored.data.equals(
      PNG.sync.read(Buffer.from((await r.render(colors, sources, assets, { format: 'png' })).bytes)).data,
    ),
  );
  const broken = { ...d, layers: [makeLayer('missing', { sticker: 'bad' })] };
  await assert.rejects(r.render(broken, sources, assets, { scale: 0.1 }));
  await assert.rejects(
    r.render({ ...d, layers: [makeLayer('text', { label: label(String.fromCodePoint(0x10ffff)) })] }, sources, assets, {
      scale: 0.1,
    }),
  );
  const stale = new AbortController();
  stale.abort();
  await assert.rejects(r.render(d, sources, assets, { signal: stale.signal }));
  console.log('PASS ink, all effects outside overlays, invalid layers, glyphs and cancellation');
  const heavy = {
    ...d,
    layers: stickers.slice(0, 30).map((art, i) =>
      makeLayer(art.name, {
        sticker: art.id,
        w: 0.12,
        h: 0.12,
        x: 0.1 + (i % 6) * 0.16,
        y: 0.1 + Math.floor(i / 6) * 0.19,
      }),
    ),
  };
  const time = () => Number(process.hrtime.bigint() / 1000000n);
  const cost = [];
  await r.render(heavy, sources, assets, { scale: 0.3 });
  for (let j = 1; j <= 20; j++) {
    const t = time();
    await r.render({ ...heavy, layers: heavy.layers.map((l, i) => (i ? l : { ...l, x: j / 30 })) }, sources, assets, {
      scale: 0.3,
    });
    cost.push(time() - t);
  }
  const start = time();
  await r.render(heavy, sources, assets, { format: 'png' });
  console.log(
    '4 tiles + 30 layers · 480 px p50 render ms',
    cost.sort((a, b) => a - b)[9],
    '· 1600 px PNG ms',
    time() - start,
  );
  r.dispose();
  fonts.forEach((f) => f.dispose());
  console.log('PASS actual PNG, 8 text styles, 24 frames and 12 templates');
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
