const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { chromium } = require('playwright-core');

const origin = process.env.PHOTOBOOTH_WEB_URL ?? 'http://localhost:8081';
const points = [[80, 80], [220, 300], [540, 300], [24, 24], [110, 2280]];

async function openPrototype(page) {
  await page.goto(origin);
  await page.getByRole('button', { name: 'Mở prototype B3.01' }).click();
  await page.getByRole('button', { name: 'Bật camera' }).waitFor({ timeout: 90_000 });
  const preview = page.getByAltText('Xem trước bố cục').first();
  await preview.or(page.getByText('Không tạo được bản xem trước.')).first().waitFor();
  assert.ok(await preview.isVisible(), await page.locator('body').innerText());
}

async function inspectImage(page, bytes, mime, samples) {
  return page.evaluate(async ({ bytes, mime, samples }) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(bytes)], { type: mime }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return {
      width: canvas.width,
      height: canvas.height,
      pixels: samples.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data)),
    };
  }, { bytes, mime, samples });
}

async function download(page, format, samples = []) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: `Xuất ${format.toUpperCase()}` }).click(),
  ]);
  assert.match(file.suggestedFilename(), new RegExp(`^krankt-photobooth-\\d{8}-\\d{6}\\.${format}$`));
  const bytes = await readFile(await file.path());
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  if (format === 'png') {
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  } else {
    assert.equal(bytes.subarray(0, 3).toString('hex'), 'ffd8ff');
    assert.equal(bytes.subarray(-2).toString('hex'), 'ffd9');
  }
  const image = await inspectImage(page, bytes.toJSON().data, mime, samples);
  const result = await page.getByText('Đã khởi tạo tải xuống', { exact: false }).innerText();
  console.log(result);
  return image;
}

async function run() {
  const browser = await chromium.launch({
    channel: process.env.PHOTOBOOTH_CHROMIUM_CHANNEL ?? 'chrome',
    args: ['--use-fake-device-for-media-stream'],
  });
  try {
    console.log(`Chromium ${browser.version()} · camera giả lập`);
    const context = await browser.newContext({ permissions: ['camera'], acceptDownloads: true });
    const page = await context.newPage();
    const traffic = [];
    let wasm;
    page.on('request', (request) => traffic.push({ method: request.method(), url: request.url() }));
    page.on('response', (response) => {
      if (response.url().endsWith('/canvaskit.wasm')) wasm = response;
    });
    page.on('pageerror', (error) => console.error(error));
    await openPrototype(page);
    assert.equal(wasm?.status(), 200);
    assert.match(wasm.headers()['content-type'], /application\/wasm/);
    const grid = await download(page, 'png', points);
    assert.deepEqual([grid.width, grid.height], [1600, 2400]);
    assert.deepEqual(grid.pixels, [
      [185, 60, 80, 255], [250, 250, 250, 255], [24, 38, 54, 255], [248, 245, 240, 255], [101, 72, 91, 255],
    ]);
    const preview = await page.getByAltText('Xem trước bố cục').first().evaluate(async (image, samples) => {
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return samples.map(([x, y]) => Array.from(ctx.getImageData(x / 4, y / 4, 1, 1).data));
    }, points);
    assert.deepEqual(preview, grid.pixels);
    const gridJpg = await download(page, 'jpg', points);
    assert.deepEqual([gridJpg.width, gridJpg.height], [1600, 2400]);
    gridJpg.pixels.forEach((pixel, index) => {
      pixel.forEach((value, channel) => assert.ok(Math.abs(value - grid.pixels[index][channel]) < 8));
    });
    await page.getByRole('button', { name: 'Lật ngang ảnh' }).click();
    await page.getByRole('button', { name: 'Áp dụng lọc đen trắng' }).click();
    const edited = await download(page, 'png', points);
    assert.equal(edited.pixels[0][0], edited.pixels[0][1]);
    assert.equal(edited.pixels[0][1], edited.pixels[0][2]);
    assert.equal(edited.pixels[1][0], edited.pixels[1][1]);
    assert.ok(edited.pixels[1][0] < 65);
    assert.deepEqual(edited.pixels[2], grid.pixels[1]);
    assert.deepEqual(edited.pixels[4], grid.pixels[4]);
    await page.getByRole('button', { name: 'Thử dải 4 ô' }).click();
    const strip = await download(page, 'jpg');
    assert.deepEqual([strip.width, strip.height], [800, 2400]);

    await page.getByRole('button', { name: 'Bật camera' }).click();
    await page.getByRole('button', { name: 'Chụp ảnh' }).click();
    await page.getByAltText('Ảnh vừa chụp').first().waitFor();
    const capture = await download(page, 'png', [[160, 160], [260, 260]]);
    assert.deepEqual([capture.width, capture.height], [800, 2400]);
    assert.ok(capture.pixels.some((pixel) => pixel[0] !== 248));
    assert.equal(traffic.filter(({ url, method }) => /^https?:/.test(url)
      && (new URL(url).origin !== origin || method !== 'GET')).length, 0);
    const session = await context.newCDPSession(page);
    const { usedSize } = await session.send('Runtime.getHeapUsage');
    console.log(`Heap JS sau kiểm thử: ${(usedSize / 1024 ** 2).toFixed(1)} MiB`);
    await context.close();

    const denied = await browser.newContext();
    const deniedPage = await denied.newPage();
    const cdp = await denied.newCDPSession(deniedPage);
    await cdp.send('Browser.setPermission', { permission: { name: 'camera' }, setting: 'denied', origin });
    await openPrototype(deniedPage);
    await deniedPage.getByRole('button', { name: 'Bật camera' }).click();
    await deniedPage.getByText('Quyền camera bị từ chối', { exact: false }).waitFor();
    await denied.close();

    const missing = await browser.newContext();
    await missing.addInitScript(() => {
      navigator.mediaDevices.enumerateDevices = async () => [];
    });
    const missingPage = await missing.newPage();
    await openPrototype(missingPage);
    await missingPage.getByRole('button', { name: 'Bật camera' }).click();
    await missingPage.getByText('Không tìm thấy camera trên thiết bị.').waitFor();
    console.log('Đạt: tải WASM, pixel render, tải tệp, camera giả lập, từ chối quyền và thiếu camera.');
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
