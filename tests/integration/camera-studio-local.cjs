const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { chromium } = require('playwright-core');

const origin = 'http://localhost:8081';
const realCamera = process.env.PHOTOBOOTH_REAL_CAMERA === '1';
const local = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status',
  '--workdir', '.expo/b304-sandbox', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const api = local.API_URL;
assert.match(api, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.ok(local.SERVICE_ROLE_KEY);
const token = local.SERVICE_ROLE_KEY;
const headers = { apikey: token, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };

async function main() {
  const email = `studio-${randomUUID()}@example.test`;
  const password = `Camera-7-${randomUUID()}`;
  const account = await fetch(api + '/auth/v1/admin/users', {
    method: 'POST', headers, body: JSON.stringify({ email, password, email_confirm: true }),
  });
  assert.equal(account.status, 200);
  const { id } = await account.json();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: realCamera ? [] : ['--use-fake-device-for-media-stream'] });
    const context = await browser.newContext({ viewport: { width: 430, height: 932 } });
    const page = await context.newPage();
    const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
    const status = (label) => page.getByText(label, { exact: true });
    const field = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
    async function download(format, width, height) {
      const [file] = await Promise.all([page.waitForEvent('download'), button('Tải ảnh xuống').click()]);
      assert.match(file.suggestedFilename(), new RegExp(`^krankt-photobooth-\\d{8}-\\d{6}\\.${format}$`));
      const bytes = await readFile(await file.path());
      if (format === 'png') {
        assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
        for (let offset = 8; offset + 12 <= bytes.length; offset += 12 + bytes.readUInt32BE(offset)) {
          assert.ok(!['eXIf', 'tEXt', 'zTXt', 'iTXt'].includes(bytes.toString('latin1', offset + 4, offset + 8)));
        }
      } else {
        assert.deepEqual([...bytes.subarray(0, 3)], [255, 216, 255]);
        assert.deepEqual([...bytes.subarray(-2)], [255, 217]);
        assert.equal(bytes.includes(Buffer.from('Exif\0\0')), false);
      }
      const decoded = await page.evaluate(async ({ url, content }) => {
        const mime = (await (await fetch(url)).blob()).type;
        const data = Uint8Array.from(atob(content), (ch) => ch.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([data], { type: mime }));
        try { return { width: bitmap.width, height: bitmap.height, mime }; }
        finally { bitmap.close(); }
      }, { url: file.url(), content: bytes.toString('base64') });
      assert.deepEqual(decoded, { width, height, mime: format === 'png' ? 'image/png' : 'image/jpeg' });
      const detail = page.getByText(new RegExp(`^${width} × ${height} px · .* · \\d+ ms$`));
      const time = Number((await detail.textContent()).match(/(\d+) ms$/)[1]);
      console.log(`PASS ${format.toUpperCase()} ${width}×${height}, ${bytes.length} bytes, render ${time} ms.`);
      return file.url();
    }
    async function verifyExport(count, resilient = false) {
      const width = count === 2 || count === 6 ? 1600 : 800;
      await button('Xuất ảnh').click();
      await page.waitForURL('**/studio/export');
      await page.getByAltText('Xem trước ảnh xuất').waitFor();
      await page.waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth);
      if (resilient) {
        await page.evaluate(() => {
          const original = URL.createObjectURL;
          window.__restoreStudioExportUrl = () => { URL.createObjectURL = original; };
          URL.createObjectURL = () => { throw new Error('Synthetic memory failure'); };
        });
        await button('Tạo tệp PNG').click();
        await page.getByRole('alert').filter({ hasText: 'Chưa tạo được tệp' }).waitFor();
        await page.evaluate(() => {
          window.__restoreStudioExportUrl();
          delete window.__restoreStudioExportUrl;
          const original = URL.createObjectURL;
          window.__studioExportFiles = 0;
          URL.createObjectURL = (blob) => {
            if (blob.type === 'image/png') window.__studioExportFiles++;
            return original.call(URL, blob);
          };
        });
        await button('Tạo tệp PNG').evaluate((element) => { element.click(); element.click(); });
      } else {
        await button('Tạo tệp PNG').click();
      }
      const pngUrl = await download('png', width, 2400);
      if (resilient) {
        assert.equal(await page.evaluate(() => window.__studioExportFiles), 1);
        await page.evaluate(() => {
          const prototype = HTMLAnchorElement.prototype;
          const original = Object.getOwnPropertyDescriptor(prototype, 'download');
          window.__restoreDownload = () => Object.defineProperty(prototype, 'download', original);
          delete prototype.download;
        });
        try {
          await button('Tải ảnh xuống').click();
          await status('Trình duyệt không hỗ trợ tải trực tiếp. Mở ảnh để lưu bằng trình duyệt.').waitFor();
        } finally {
          await page.evaluate(() => { window.__restoreDownload(); delete window.__restoreDownload; });
        }
        const [fallback] = await Promise.all([context.waitForEvent('page'), button('Mở ảnh để lưu').click()]);
        await fallback.waitForURL(pngUrl);
        await fallback.close();
      }

      await button('JPG').click();
      await button('Tạo tệp JPG').click();
      await download('jpg', width, 2400);
      if (resilient) {
        await page.waitForFunction(async (url) => {
          try { await fetch(url); return false; } catch { return true; }
        }, pngUrl);
        await button(`${width / 2} × 1200 px`).click();
        await context.setOffline(true);
        try {
          await button('Tạo tệp JPG').click();
          await download('jpg', width / 2, 1200);
        } finally {
          await context.setOffline(false);
        }
        await button('Bắt đầu phiên mới').click();
        await button('Giữ phiên hiện tại').click();
        await page.getByAltText('Xem trước ảnh xuất').waitFor();
        console.log('PASS simulated preparation failure, retry, duplicate-click lock, reduced size, offline rendering, Blob cleanup and keep session.');
      }
      await button('Về chỉnh sửa ảnh').click();
      await page.waitForURL('**/studio/editor');
      await button('Về xem lại ảnh').click();
      await page.waitForURL('**/studio/review');
    }
    await page.goto(origin + '/studio/camera');
    await page.waitForFunction(() => location.pathname === '/login');
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await button('Đăng nhập').click();
    await button('Khám phá khung').click();
    await field('Tìm khung').fill('Quiet White');
    await button(/Quiet White,/).click();
    await button('Dùng khung này').click();
    await page.waitForURL('**/studio/camera');

    const writes = [];
    page.on('request', (request) => {
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method()) && /^https?:/.test(request.url()) &&
          new URL(request.url()).origin !== origin) writes.push(request.method());
    });
    if (realCamera) {
      await context.grantPermissions(['camera'], { origin });
      await button('Bật camera').click();
      await button('Bắt đầu chụp').click();
      await status('Đã chụp đủ 2/2 ảnh').waitFor();
      await page.waitForFunction(() => location.pathname === '/studio/review' && !document.querySelector('video'));
      assert.deepEqual(writes, []);
      console.log('PASS real webcam streamed and captured 2/2 photos through the framed flow, with no network writes.');
      return;
    }

    const cdp = await context.newCDPSession(page);
    await cdp.send('Browser.setPermission', { permission: { name: 'camera' }, setting: 'denied', origin });
    await button('Bật camera').click();
    await page.getByRole('alert').filter({ hasText: 'Quyền camera bị từ chối' }).waitFor();
    await context.grantPermissions(['camera'], { origin });
    const permission = await page.evaluate(async () => (await navigator.permissions.query({ name: 'camera' })).state);
    assert.equal(permission, 'granted');
    await page.evaluate(() => {
      navigator.mediaDevices.enumerateDevices = async () => [];
    });
    await button('Thử lại camera').click();
    await page.getByRole('alert').filter({ hasText: 'Không tìm thấy camera' }).waitFor();
    await page.evaluate(() => { delete navigator.mediaDevices.enumerateDevices; });
    await page.evaluate(() => {
      navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Synthetic busy camera', 'NotReadableError'); };
    });
    await button('Thử lại camera').click();
    await page.getByRole('alert').filter({ hasText: 'Camera đang bận' }).waitFor();
    await page.evaluate(() => { delete navigator.mediaDevices.getUserMedia; });

    await button('Thử lại camera').click();
    const start = button('Bắt đầu chụp');
    await page.waitForFunction(() => Boolean(document.querySelector('video')?.srcObject?.getTracks().length));
    const viewfinder = page.getByTestId('studio-camera-viewfinder');
    const cameraComposition = page.getByTestId('camera-composition');
    const framePhoto = (slot) => page.getByTestId(`camera-composition-slot-${slot}`).locator('img[src^="blob:"]');
    const overlay = cameraComposition.getByAltText('Lớp phủ khung ảnh');
    await overlay.waitFor({ state: 'visible' });
    assert.equal(await viewfinder.getByAltText('Lớp phủ khung ảnh').count(), 0);
    const mobileViewfinder = await viewfinder.boundingBox();
    const mobileComposition = await cameraComposition.boundingBox();
    assert.ok(mobileViewfinder && mobileComposition && mobileComposition.y > mobileViewfinder.y + mobileViewfinder.height);
    assert.equal(await button('Đổi camera').count(), 0);
    await page.evaluate(() => { window.__studioTestTracks = document.querySelector('video').srcObject.getTracks(); });
    await button('5 giây').click();
    await button('10 giây').click();
    await button('3 giây').click();
    await start.evaluate((element) => { element.click(); element.click(); });
    await page.getByRole('timer').waitFor();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
    });
    await status('Camera đang tắt').waitFor();
    await status('Đã chụp 0/2 ảnh').waitFor();
    await page.waitForFunction(() => window.__studioTestTracks.every((track) => track.readyState === 'ended'));

    await page.evaluate(() => {
      const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        const stream = await open(constraints);
        if (typeof constraints?.video !== 'object') return stream;
        window.__lateStudioTracks = stream.getTracks();
        await new Promise((resolve) => { window.__releaseLateStudio = resolve; });
        return stream;
      };
    });
    await button('Bật camera').click();
    await page.waitForFunction(() => Boolean(window.__releaseLateStudio));
    await button('Tắt camera').click();
    await page.evaluate(() => {
      window.__releaseLateStudio();
      delete navigator.mediaDevices.getUserMedia;
    });
    await page.waitForFunction(() => window.__lateStudioTracks.every((track) => track.readyState === 'ended'));

    await page.setViewportSize({ width: 1280, height: 900 });
    await button('Bật camera').click();
    await start.click();
    await status('Đã chụp 1/2 ảnh').waitFor();
    await framePhoto(1).waitFor({ state: 'visible' });
    assert.equal(await framePhoto(2).count(), 0);
    await button('Dừng và giữ ảnh').click();
    await status('Camera đang tắt').waitFor();
    await status('Đã chụp 1/2 ảnh').waitFor();
    await framePhoto(1).waitFor({ state: 'visible' });
    await button('Bật camera').click();
    await button('Tiếp tục chụp').click();
    await status('Đã chụp đủ 2/2 ảnh').waitFor();
    await page.waitForFunction(() => location.pathname === '/studio/review' && !document.querySelector('video'));
    const image = (slot) => page.getByAltText(`Ảnh ${slot}`, { exact: true });
    const sources = () => Promise.all([image(1).getAttribute('src'), image(2).getAttribute('src')]);
    const original = await sources();
    assert.ok(original.every((source) => source?.startsWith('blob:')));
    await page.getByTestId('review-composition').getByAltText('Lớp phủ khung ảnh').waitFor();
    await button('Xem ảnh 2').click();
    await page.getByRole('dialog').getByRole('heading', { name: 'Ảnh 2', exact: true }).waitFor();
    await page.keyboard.press('Escape');
    await button('Chụp lại tất cả').click();
    await button('Giữ ảnh hiện tại').click();
    assert.deepEqual(await sources(), original);

    await button('Chụp lại ảnh 2').click();
    await page.getByRole('heading', { name: 'Chụp lại ảnh 2' }).waitFor();
    await button('Bật camera').click();
    await button('Chụp lại ảnh').click();
    await page.getByRole('timer').waitFor();
    await button('Hủy chụp lại').click();
    await page.waitForURL('**/studio/review');
    assert.deepEqual(await sources(), original);

    await button('Chụp lại ảnh 2').click();
    await button('Bật camera').click();
    await page.evaluate(() => {
      window.__studioOriginalToBlob = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = (callback) => callback(new Blob(['invalid'], { type: 'image/jpeg' }));
    });
    await button('Chụp lại ảnh').click();
    await page.getByRole('alert').filter({ hasText: 'Không chụp được ảnh' }).waitFor();
    await page.evaluate(() => {
      HTMLCanvasElement.prototype.toBlob = window.__studioOriginalToBlob;
      delete window.__studioOriginalToBlob;
    });
    await button('Thử lại camera').click();
    await button('Chụp lại ảnh').click();
    await page.waitForURL('**/studio/review');
    await button('Xem ảnh 2').waitFor();
    const [first, second] = await sources();
    assert.equal(first, original[0]);
    assert.ok(second?.startsWith('blob:'));
    assert.notEqual(second, original[1]);
    assert.equal(await page.evaluate(async (uri) => {
      try { return (await fetch(uri)).ok; } catch { return false; }
    }, original[1]), false);

    await button('Đổi bố cục').click();
    await button('Dải 3 ảnh · 3 ảnh').click();
    await button('Chụp không khung').click();
    await button('Giữ phiên hiện tại').click();
    await page.goBack();
    await page.waitForURL('**/studio/review');
    assert.deepEqual(await sources(), [first, second]);
    await button('Xác nhận ảnh').click();
    await page.waitForURL('**/studio/editor');
    await page.getByRole('heading', { name: 'Chỉnh sửa ảnh' }).waitFor();
    const preview = page.getByAltText('Bản xem trước ảnh ghép');
    await preview.waitFor();
    const defaultPreview = await preview.getAttribute('src');
    await button('Đen trắng').click();
    await page.waitForFunction((previous) => document.querySelector('img[alt="Bản xem trước ảnh ghép"]')?.src !== previous, defaultPreview);
    await button('Ảnh 2').click();
    await button('Lật ngang ảnh 2').click();
    await button('Bỏ lật ảnh 2').waitFor();
    await button('Đổi khung').click();
    const editorFrames = page.getByRole('dialog');
    async function pickRosePair() {
      const rose = editorFrames.getByRole('button', { name: 'Rose Pair, Cặp đôi' });
      const next = editorFrames.getByRole('button', { name: 'Trang sau' });
      for (;;) {
        await rose.or(next).first().waitFor();
        assert.equal(await editorFrames.getByRole('button', { name: /Seoul Paper/ }).count(), 0);
        if (await rose.isVisible()) return rose.click();
        const firstCard = editorFrames.getByRole('button', { name: /, / }).first();
        const label = await firstCard.getAttribute('aria-label');
        await next.click();
        await editorFrames.getByRole('button', { name: label, exact: true }).waitFor({ state: 'hidden' });
      }
    }
    await pickRosePair();
    await status('Rose Pair · 1600 × 2400 px').waitFor();
    await button('Về xem lại ảnh').click();
    await page.waitForURL('**/studio/review');
    assert.deepEqual(await sources(), [first, second]);
    await button('Xác nhận ảnh').click();
    await button('Ảnh 2').click();
    await button('Bỏ lật ảnh 2').waitFor();
    await status('Rose Pair · 1600 × 2400 px').waitFor();
    await page.setViewportSize({ width: 430, height: 932 });
    await page.waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth);
    const roseOverlay = (url) => url.pathname.includes('/20000000-0000-4000-8000-000000000006/') &&
      (url.pathname.startsWith('/frames/') || url.pathname.endsWith('/overlay.png'));
    const blockOverlay = (route) => route.abort();
    await page.route(roseOverlay, blockOverlay);
    await button('Đổi khung').click();
    await button('Không dùng khung').click();
    await status('Không khung · 1600 × 2400 px').waitFor();
    await button('Đổi khung').click();
    await pickRosePair();
    await editorFrames.getByRole('alert').filter({ hasText: 'Chưa tải được khung này' }).waitFor();
    await button('Đóng hộp thoại').click();
    await status('Không khung · 1600 × 2400 px').waitFor();
    await page.unroute(roseOverlay, blockOverlay);
    await button('Đổi khung').click();
    await pickRosePair();
    await status('Rose Pair · 1600 × 2400 px').waitFor();
    await page.setViewportSize({ width: 1280, height: 900 });
    await verifyExport(2, true);
    console.log('PASS editor render, per-slot filter and flip, compatible frames, overlay failure recovery, untouched originals and preserved edits.');
    console.log('PASS Review overlay/preview, cancel, invalid replacement, retake exactly one slot, original cleanup, layout cancel and guarded editor handoff.');

    assert.deepEqual(writes, []);
    console.log('PASS Studio guard, denied/missing/busy camera, retry, background and late stream release, duplicate start, retained slot and Review handoff; no network writes.');

    for (const [label, count] of [['Dải 3 ảnh', 3], ['Dải 4 ảnh', 4], ['Lưới 6 ảnh', 6]]) {
      await page.setViewportSize(count === 3 ? { width: 320, height: 800 } : { width: 430, height: 932 });
      await button('Về trang chủ').click();
      await button('Bắt đầu chụp').click();
      await button(`${label} · ${count} ảnh`).click();
      await button('Chụp không khung').click();
      await button('Đặt lại và tiếp tục').click();
      await page.waitForURL('**/studio/camera');
      await status('Không khung').waitFor();
      await button('Bật camera').click();
      await button('Bắt đầu chụp').click();
      assert.equal(await page.locator('video').count(), 1, 'Only the focused camera route can mount a preview');
      await page.getByRole('timer').waitFor();
      await status(`Đã chụp đủ ${count}/${count} ảnh`).waitFor();
      await page.waitForFunction(() => location.pathname === '/studio/review' && !document.querySelector('video'));
      assert.equal(await page.getByRole('button', { name: /Chụp lại ảnh \d/ }).count(), count);
      await page.waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth);
      const composition = await page.getByTestId('review-composition').boundingBox();
      assert.ok(composition && Math.abs(composition.width / composition.height - (count === 6 ? 2 / 3 : 1 / 3)) < 0.02);
      console.log(`PASS quick/frameless flow and Review handoff for ${count}/${count} photos.`);
      await button('Xác nhận ảnh').click();
      await verifyExport(count);
    }
    assert.deepEqual(writes, []);
    console.log('PASS quick/frameless flow from Home and Review handoff for 3/4/6 photos.');
    await button('Về trang chủ').click();
    await button('Bắt đầu chụp').click();
    await button('Duo · 2 ảnh').click();
    await button('Chụp không khung').click();
    await button('Đặt lại và tiếp tục').click();
    await button('Bật camera').click();
    await page.evaluate(() => {
      const originalToBlob = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = (callback) => {
        HTMLCanvasElement.prototype.toBlob = originalToBlob;
        callback(new Blob(['invalid'], { type: 'image/jpeg' }));
      };
    });
    await button('Bắt đầu chụp').click();
    await page.waitForURL('**/studio/review');
    await status('Không mở được ảnh này').waitFor();
    assert.equal(await button('Xác nhận ảnh').isDisabled(), true);
    assert.equal(await button('Chụp lại ảnh 1').isEnabled(), true);
    console.log('PASS damaged original shows slot recovery and blocks editor confirmation.');
    await page.goto(origin + '/studio/editor');
    await page.waitForURL('**/studio/layout');
    await page.goto(origin + '/studio/export');
    await page.waitForURL('**/studio/layout');
    console.log('PASS direct Editor and Export visits without session photos are redirected to layout.');

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(origin + '/home');
    await button('Khám phá khung').click();
    await field('Tìm khung').fill('Winter Pine');
    await button(/Winter Pine,/).click();
    await button('Dùng khung này').click();
    await page.waitForURL('**/studio/camera');
    await overlay.waitFor({ state: 'visible' });
    const desktopViewfinder = await viewfinder.boundingBox();
    const desktopComposition = await cameraComposition.boundingBox();
    assert.ok(desktopViewfinder && desktopComposition && desktopComposition.x >= desktopViewfinder.x + desktopViewfinder.width);
    assert.equal(await viewfinder.getByAltText('Lớp phủ khung ảnh').count(), 0);
    await button('Bật camera').click();
    await start.click();
    const frameSources = new Set();
    for (const slot of [1, 2, 3, 4]) {
      const photo = framePhoto(slot);
      await photo.waitFor({ state: 'visible' });
      frameSources.add(await photo.getAttribute('src'));
      if (slot < 4) assert.equal(await framePhoto(slot + 1).count(), 0);
    }
    assert.equal(frameSources.size, 4);
    await page.waitForURL('**/studio/review');
    await status('Đã chụp đủ 4/4 ảnh').waitFor();
    assert.deepEqual(writes, []);
    console.log('PASS Winter Pine frame sits to the right and fills each of four slots before Review.');
  } finally {
    await browser?.close();
    assert.ok((await fetch(api + '/auth/v1/admin/users/' + id, { method: 'DELETE', headers })).ok);
  }
}

main().catch((error) => {
  console.error(error.name, error.stack?.split('\n').find((line) => line.includes('camera-studio-local.cjs'))?.trim() ?? '');
  process.exitCode = 1;
});
