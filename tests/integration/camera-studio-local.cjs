const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');

const api = 'http://127.0.0.1:56521';
const origin = 'http://localhost:8081';
const realCamera = process.env.PHOTOBOOTH_REAL_CAMERA === '1';
const local = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status',
  '--workdir', '.expo/b304-sandbox', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
assert.equal(local.API_URL, api);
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
    await page.goto(origin + '/studio/camera');
    await page.waitForFunction(() => location.pathname === '/login');
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await button('Đăng nhập').click();
    await button('Khám phá khung').click();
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
    await page.getByAltText('Lớp phủ khung ảnh').waitFor({ state: 'visible' });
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
    await button('Dừng và giữ ảnh').click();
    await status('Camera đang tắt').waitFor();
    await status('Đã chụp 1/2 ảnh').waitFor();
    await button('Bật camera').click();
    await button('Tiếp tục chụp').click();
    await status('Đã chụp đủ 2/2 ảnh').waitFor();
    await page.waitForFunction(() => location.pathname === '/studio/review' && !document.querySelector('video'));
    assert.deepEqual(writes, []);
    console.log('PASS Studio guard, denied/missing/busy camera, retry, background and late stream release, duplicate start, retained slot and Review handoff; no network writes.');

    for (const [label, count] of [['Dải 3 ảnh', 3], ['Dải 4 ảnh', 4], ['Lưới 6 ảnh', 6]]) {
      await button('Về trang chủ').click();
      await button('Bắt đầu chụp').click();
      await button(`${label} · ${count} ảnh`).click();
      await button('Chụp không khung').click();
      await button('Đặt lại và tiếp tục').click();
      await page.waitForURL('**/studio/camera');
      await status('Không khung').waitFor();
      await button('Bật camera').click();
      await button('Bắt đầu chụp').click();
      await page.getByRole('timer').waitFor();
      await status(`Đã chụp đủ ${count}/${count} ảnh`).waitFor();
      await page.waitForFunction(() => location.pathname === '/studio/review' && !document.querySelector('video'));
      console.log(`PASS quick/frameless flow and Review handoff for ${count}/${count} photos.`);
    }
    assert.deepEqual(writes, []);
    console.log('PASS quick/frameless flow from Home and Review handoff for 3/4/6 photos.');
  } finally {
    await browser?.close();
    assert.ok((await fetch(api + '/auth/v1/admin/users/' + id, { method: 'DELETE', headers })).ok);
  }
}

main().catch((error) => {
  console.error(error.name, error.stack?.split('\n').find((line) => line.includes('camera-studio-local.cjs'))?.trim() ?? '');
  process.exitCode = 1;
});
