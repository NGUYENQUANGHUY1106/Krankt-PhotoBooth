const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

const cfg = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status',
  '--workdir', '.expo/b304-sandbox', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const api = cfg.API_URL;
assert.match(api, /^http:\/\/127\.0\.0\.1:\d+$/);
const headers = { apikey: cfg.SERVICE_ROLE_KEY, Authorization: 'Bearer ' + cfg.SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
const origin = 'http://localhost:8081';

async function main() {
  const email = 'colors-' + randomUUID() + '@example.test', password = 'Colors-7!' + randomUUID();
  const account = await fetch(api + '/auth/v1/admin/users', {
    method: 'POST', headers, body: JSON.stringify({ email, password, email_confirm: true }),
  });
  assert.ok(account.ok);
  const { id } = await account.json();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream=fps=30'] });
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['camera'] });
    await context.addInitScript(() => {
      window.usage = { frames: 0, streams: 0 };
      const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = (...args) => {
        window.usage.streams++;
        return get(...args);
      };
      // Replace just the first live frame with two known bands. Detect Y inversion as well as color drift.
      const bands = document.createElement('canvas');
      bands.width = 1;
      bands.height = 2;
      const ctx = bands.getContext('2d');
      ctx.fillStyle = '#c81e28';
      ctx.fillRect(0, 0, 1, 1);
      ctx.fillStyle = '#1946be';
      ctx.fillRect(0, 1, 1, 1);
      const gl = WebGL2RenderingContext.prototype;
      const cpu = CanvasRenderingContext2D.prototype;
      const upload = gl.texImage2D, draw = cpu.drawImage;
      gl.texImage2D = function (...args) {
        if (!window.bands && this.canvas.dataset?.renderer && args.at(-1) instanceof HTMLVideoElement) {
          args[args.length - 1] = bands;
        }
        return upload.apply(this, args);
      };
      cpu.drawImage = function (...args) {
        if (!window.bands && this.canvas.dataset?.renderer && args[0] instanceof HTMLVideoElement) args[0] = bands;
        return draw.apply(this, args);
      };
      for (const [proto, key] of [[WebGL2RenderingContext.prototype, 'drawArrays'], [CanvasRenderingContext2D.prototype, 'putImageData']]) {
        const original = proto[key];
        proto[key] = function (...args) {
          const result = original.apply(this, args);
          if (!this.canvas.dataset?.renderer) return result;
          window.usage.frames++;
          if (!window.bands) {
            window.bands = [0, this.canvas.height - 1].flatMap((y) => {
              if (proto === cpu) return Array.from(this.getImageData(0, y, 1, 1).data);
              const rgba = new Uint8Array(4);
              this.readPixels(0, this.canvas.height - y - 1, 1, 1, this.RGBA, this.UNSIGNED_BYTE, rgba);
              return Array.from(rgba);
            });
          }
          return result;
        };
      }
    });
    const page = await context.newPage();
    const errors = [], writes = [];
    page.on('pageerror', (e) => errors.push(e.name));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.type()); });
    const button = (name) => page.getByRole('button', { name, exact: true });
    async function checkBands() {
      // Expected from booth144.js for Seoul Cream at 80%.
      const expected = [207, 63, 69, 255, 60, 97, 195, 255];
      const actual = await page.evaluate(() => window.bands);
      assert.equal(actual.length, expected.length);
      assert.ok(actual.every((value, i) => Math.abs(value - expected[i]) <= 2), 'Live RGB: ' + actual);
      console.log('PASS Seoul Cream 80% live colors and orientation', actual.join(','));
    }
    const field = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
    const activate = async () => {
      await button('Bắt đầu chụp').click();
      await button('Duo · 2 ảnh').click();
      await button('Chụp không khung').click();
      await page.waitForURL('**/studio/camera');
      await button('Bật camera').click();
      await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
      await button('Bộ lọc · Original').click();
    };
    const widthCheck = async (width) => {
      await page.setViewportSize({ width, height: 870 });
      await page.waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth);
    };
    await page.goto(origin + '/login');
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await button('Đăng nhập').click();
    await page.waitForURL('**/home');
    await activate();
    const initialStreams = await page.evaluate(() => window.usage.streams);
    assert.ok(initialStreams > 0);
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !['GET', 'HEAD', 'OPTIONS'].includes(r.method()) &&
        new URL(r.url()).origin !== origin) writes.push(r.method());
    });
    const search = field('Tìm bộ lọc');
    await search.fill('no such filter');
    await page.getByText('Không tìm thấy bộ lọc.').waitFor();
    await search.fill('HAN QUOC');
    await button('Seoul Cream').click();
    await page.waitForFunction(() => window.usage.frames > 3);
    await checkBands();
    await page.waitForFunction(() => new Set([...document.querySelectorAll('img[src^="data:image/jpeg"]')].map((i) => i.src)).size >= 3);
    const mode = await page.locator('canvas[data-renderer]').getAttribute('data-renderer');
    const fps = await page.evaluate(async () => {
      const now = performance.now(), frames = window.usage.frames;
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return (window.usage.frames - frames) * 1000 / (performance.now() - now);
    });
    console.log('Live preview renderer and measured FPS', mode, fps.toFixed(1));
    await button('Yêu thích Seoul Cream').click();
    await button('Yêu thích').click();
    await button('Bỏ yêu thích Seoul Cream').waitFor();
    await button('Gần đây').click();
    await button('Seoul Cream').waitFor();
    await field('Cường độ bộ lọc').press('Home');
    await page.getByText('0%', { exact: true }).waitFor();
    await field('Cường độ bộ lọc').press('End');
    await page.getByText('100%', { exact: true }).waitFor();
    await button('Mặc định 80%').click();
    await page.getByText('80%', { exact: true }).waitFor();
    const hold = button('Giữ xem ảnh gốc');
    await hold.focus();
    await page.keyboard.down('Space');
    await page.locator('canvas[data-renderer]').waitFor({ state: 'hidden' });
    await page.keyboard.up('Space');
    await page.locator('canvas[data-renderer]').waitFor();
    for (const w of [320, 430, 768, 1280]) await widthCheck(w);
    await button('Hai màu').click();
    await button('Bắt đầu chụp').click();
    await page.getByRole('timer').waitFor();
    await button('Blueprint').click();
    await page.waitForURL('**/studio/review');
    assert.equal(await page.evaluate(() => window.usage.streams), initialStreams);
    assert.equal(await page.locator('video, canvas[data-renderer]').count(), 0);
    await page.locator('img[alt="Ảnh 1"][src^="data:image/jpeg"]').waitFor();
    await page.locator('img[alt="Ảnh 2"][src^="data:image/jpeg"]').waitFor();
    await button('Chụp lại ảnh 2').click();
    await button('Bộ lọc · Blueprint').waitFor();
    await button('Bật camera').click();
    await button('Chụp lại ảnh').click();
    await page.waitForURL('**/studio/review');
    await button('Xác nhận ảnh').click();
    await page.waitForURL('**/studio/editor');
    await page.getByAltText('Bản xem trước ảnh ghép').waitFor();
    await button('Hàn Quốc').click();
    await button('Cherry Milk').click();
    await button('Ảnh 2').click();
    await page.getByText('Blueprint', { exact: true }).waitFor();
    await button('Áp dụng cho tất cả').click();
    await button('Ảnh 1').click();
    await page.getByText('Blueprint', { exact: true }).waitFor();
    await field('So sánh trước sau').press('ArrowRight');
    await page.getByTestId('original-comparison').waitFor();
    await field('So sánh trước sau').press('Home');
    await page.getByTestId('original-comparison').waitFor({ state: 'hidden' });
    for (const w of [320, 430, 768, 1280]) await widthCheck(w);
    await button('Xuất ảnh').click();
    await button('Tạo tệp PNG').click();
    await button('Tải ảnh xuống').waitFor();
    assert.deepEqual(writes, []);
    console.log('PASS live filters, thumbnails, search, intensity, comparison, capture, retake, editor and PNG.');
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl2' && this.dataset.renderer) return null;
        return get.call(this, type, ...args);
      };
      HTMLVideoElement.prototype.requestVideoFrameCallback = undefined;
    });
    await page.goto(origin + '/home');
    await activate();
    await button('Yêu thích').click();
    await button('Seoul Cream').click();
    await button('Bỏ yêu thích Seoul Cream').click();
    await page.getByText('Nhấn ♡ để thêm bộ lọc yêu thích.').waitFor();
    await page.locator('canvas[data-renderer="canvas2d"]').waitFor();
    await page.waitForFunction(() => window.usage.frames > 2);
    await checkBands();
    await button('Xóa bộ lọc').click();
    await page.locator('canvas[data-renderer]').waitFor({ state: 'hidden' });
    await page.evaluate(() => {
      const save = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'krankt.filters.v1') throw new Error('Storage unavailable');
        return save.call(this, key, value);
      };
      const live = document.querySelector('canvas[data-renderer]').getContext('2d');
      live.getImageData = () => { throw new Error('Preview unavailable'); };
    });
    await button('Hàn Quốc').click();
    await button('Seoul Cream').click();
    await page.getByText(/Trình lưu trữ không khả dụng/).waitFor();
    await page.getByText(/Đã trở về Original/).waitFor();
    await button('Bộ lọc · Original').waitFor();
    assert.ok(await button('Bắt đầu chụp').isEnabled());
    await button('Tắt camera').click();
    await page.waitForFunction(() => !document.querySelector('video'));
    assert.deepEqual(errors, []);
    console.log('PASS persisted favorites, Canvas 2D and animation frame fallback, cleanup, no console errors.');
  } finally {
    await browser?.close();
    assert.ok((await fetch(api + '/auth/v1/admin/users/' + id, { method: 'DELETE', headers })).ok);
  }
}

main().catch((error) => {
  console.error(error.name, error.stack?.split('\n').find((line) => line.includes('filters-local.cjs'))?.trim());
  process.exitCode = 1;
});
