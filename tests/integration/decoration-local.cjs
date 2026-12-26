const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { Buffer } = require('node:buffer');
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

const cfg = JSON.parse(
  execFileSync(
    process.execPath,
    ['node_modules/supabase/dist/supabase.js', 'status', '--workdir', '.expo/b304-sandbox', '-o', 'json'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  ),
);
const api = cfg.API_URL;
assert.match(api, /^http:\/\/127\.0\.0\.1:\d+$/);
const headers = {
  apikey: cfg.SERVICE_ROLE_KEY,
  Authorization: 'Bearer ' + cfg.SERVICE_ROLE_KEY,
  'Content-Type': 'application/json',
};
const origin = 'http://localhost:8081';

async function main() {
  const email = 'colors-' + randomUUID() + '@example.test',
    password = 'Colors-7!' + randomUUID();
  const account = await fetch(api + '/auth/v1/admin/users', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  assert.ok(account.ok);
  const { id } = await account.json();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream=fps=30'] });
    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      hasTouch: true,
      deviceScaleFactor: Number(process.env.DPR || 1),
      permissions: ['camera'],
    });

    const fs = require('node:fs'),
      { PNG } = require('pngjs');
    const dir = '.expo/editor/';
    fs.mkdirSync(dir, { recursive: true });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const keys = new Set();
      const add = window.addEventListener.bind(window);
      const remove = window.removeEventListener.bind(window);
      window.addEventListener = function (kind, callback, ...args) {
        if (kind === 'keydown') keys.add(callback);
        return add(kind, callback, ...args);
      };
      window.removeEventListener = function (kind, callback, ...args) {
        if (kind === 'keydown') keys.delete(callback);
        return remove(kind, callback, ...args);
      };
      window.keyCount = () => keys.size;
    });
    let step = 'login';
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.name);
      console.log('pageerror', e.name);
    });
    page.setDefaultTimeout(45000);
    const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
    const click = async (name) => {
      step = name;
      await button(name).click();
    };
    const field = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
    const shot = async (name) => page.screenshot({ path: dir + name + '.png' });
    const wait = (ms) => page.waitForTimeout(ms);
    try {
      await page.goto(origin + '/login', { timeout: 90000 });
      await field('Email').fill(email, { timeout: 75000 });
      await field('Mật khẩu').fill(password);
      await click('Đăng nhập');
      await page.waitForURL('**/home');
      await click('Bắt đầu chụp');
      await click('Lưới 6 ảnh · 6 ảnh');
      await click('Chụp không khung');
      await click('Bật camera');
      await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
      await click('Bắt đầu chụp');
      await page.waitForURL('**/studio/review', { timeout: 45000 });
      await click('Bỏ qua');
      await page.waitForURL('**/studio/editor');
      await page.getByAltText('Bản xem trước ảnh ghép').waitFor({ timeout: 90000 });
      await click('Về xem lại ảnh');
      console.log('E01 old path OK');
      const open = async () => {
        const t = Date.now();
        await click('Tự trang trí');
        await page.getByTestId('sheet-image').waitFor({ timeout: 90000 });
        console.log('editor opened ms', Date.now() - t);
      };
      await open();
      const listeners = await page.evaluate(() => window.keyCount());
      await click('Dải 4 ảnh');
      await click('Áp dụng');
      await click('Ảnh');
      await click('Nguồn 6');
      await click('Ô 2');
      await click('Chỉnh khung cắt');
      await click('Lật ngang');
      await click('Xong');
      await click('Dùng lại ảnh này');
      await click('Chỉnh khung cắt');
      await click('Lật dọc');
      await click('Xong');
      await click('Filter');
      await field('Tìm bộ lọc').fill('Seoul Cream');
      await click('Seoul Cream');
      const intensity = page.getByRole('slider', { name: 'Cường độ bộ lọc' });
      await intensity.scrollIntoViewIfNeeded();
      const slider = await intensity.boundingBox();
      await page.mouse.move(slider.x + slider.width * 0.8, slider.y + slider.height / 2);
      await page.mouse.down();
      await page.mouse.move(slider.x + slider.width * 0.2, slider.y + slider.height / 2, { steps: 12 });
      await page.mouse.up();
      assert.ok(Number(await intensity.inputValue()) < 40);
      await field('Tìm bộ lọc').fill('Blueprint');
      await click('Blueprint');
      await page.getByRole('slider', { name: 'Cường độ bộ lọc' }).press('Home');
      assert.equal(await intensity.inputValue(), '0');
      await click('Mặc định 80%');
      await click('Áp dụng cho tất cả');
      await click('Ô 1');
      await click('Xóa bộ lọc');
      await click('Ô 2');
      assert.equal(await page.getByRole('slider', { name: 'Cường độ bộ lọc' }).inputValue(), '80');
      await click('Ảnh');
      await click('Nguồn 3');
      await click('Ô 3');
      await click('Ô 2');
      console.log('E03 E10 E11 independent colors and copy');
      await click('Sticker');
      await field('Tìm sticker').fill('tai tho');
      await click('Tai thỏ');
      await click('Thêm yêu thích');
      await click('Gắn vào ảnh 2');
      await click('Yêu thích');
      await button('Tai thỏ').waitFor();
      const upload = async (buffer) => {
        const picker = page.waitForEvent('filechooser');
        await click('Tải sticker cá nhân');
        await (await picker).setFiles({ name: 'test.png', mimeType: 'image/png', buffer });
      };
      const logo = new PNG({ width: 120, height: 60 });
      logo.data.fill(0);
      logo.data.fill(255, 4 * 120 * 20, 4 * 120 * 40);
      await upload(PNG.sync.write(logo));
      await page.getByText('Ảnh cá nhân · Trên toàn tờ', { exact: true }).waitFor();
      await upload(Buffer.from('bad file'));
      await page.getByText(/Không đọc được ảnh/).waitFor();
      await upload(Buffer.alloc(10485761));
      await page.getByText(/Không đọc được ảnh/).waitFor();
      await click('Xóa lớp');
      await page.evaluate(() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (k === 'krankt.art.favorites.1') throw new DOMException('Full', 'QuotaExceededError');
          return original.call(this, k, v);
        };
      });
      await click('Tai thỏ');
      await click('Bỏ thích');
      await page.getByText(/Bộ nhớ tùy chọn/).waitFor();
      await click('Xóa lớp');
      console.log('E07 E13 E17 alpha import, invalid and large files, storage failure');
      await click('Chữ');
      await click('Thêm chữ');
      await field('Nội dung chữ').fill('Đà Nẵng • Hẹn nhau lần sau!\nNguyễn Thị Ánh');
      await click('Serif');
      await click('Máy ảnh');
      assert.match(await field('Nội dung chữ').inputValue(), /^\d{2}\/\d{2}\/\d{4}$/);
      await click('Bố cục');
      await click('Lưới 2 × 2');
      await click('Áp dụng');
      await click('Hoàn tác');
      await click('Làm lại');
      await click('Cặp ngang');
      await click('Áp dụng');
      await click('Hoàn tác');
      await click('Làm lại');
      await click('Hoàn tác');
      // Arrange the date and the caption separately before trying other designs.
      const stage = page.getByTestId('paper-stage');
      const paper = await stage.boundingBox();
      const side = Math.min(paper.width, paper.height) - 40;
      const moveLabel = async (from, to) => {
        const x = paper.x + paper.width / 2;
        const y = paper.y + paper.height / 2;
        await page.mouse.move(x + side * from, y + side * from);
        await page.mouse.down();
        await page.mouse.move(x, y + side * to, { steps: 10 });
        await page.mouse.up();
      };
      await moveLabel(0.05, 0.29);
      await moveLabel(0.025, -0.26);
      await click('Mẫu');
      await click('Seoul Diary');
      await click('Our Trip');
      await click('Cherry Date');
      await click('Hủy');
      await click('Seoul Diary');
      await click('Áp dụng');
      await click('Hoàn tác');
      await click('Sticker');
      await wait(500);
      const area = await stage.boundingBox();
      step = 'drag sticker';
      await button('Trái tim đôi').dragTo(stage, {
        targetPosition: { x: area.width / 2 - 140, y: area.height / 2 + 40 },
      });
      await wait(350);
      await click('Xóa lớp');
      await click('Hoàn tác');
      await click('Quay lại');
      await page.waitForURL('**/studio/review');
      await open();
      await click('Quay lại');
      await click('Chụp lại ảnh 1');
      await click('Bật camera');
      await click('Chụp lại ảnh');
      await page.waitForURL('**/studio/review', { timeout: 20000 });
      await open();
      await click('Lớp');
      await button('Chọn lớp Tai thỏ').waitFor();
      assert.equal(await page.evaluate(() => window.keyCount()), listeners);
      console.log('E02 retake retained layers');
      await click('Mẫu');
      await click('Seoul Diary');
      await click('Áp dụng');
      await click('Sticker');
      await wait(600);
      for (const [width, height] of [
        [1366, 768],
        [1920, 1080],
        [768, 1024],
        [390, 844],
        [360, 800],
      ]) {
        step = 'viewport ' + width;
        await page.setViewportSize({ width, height });
        await wait(450);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
        const box = await button('Hoàn tất').boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width + 1 && box.y >= 0 && box.y + box.height <= height);
        await shot('screen-' + width);
      }
      console.log('E18 viewports OK');
      await button('Vẽ').tap();
      for (let i = 0; i < 4; i++) await button('Phóng to').tap();
      await button('200% · Vừa').waitFor();
      const draw = async () => {
        const r = await stage.boundingBox(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        await page.mouse.move(x - 55, y + 30);
        await page.mouse.down();
        await page.mouse.move(x + 50, y - 20, { steps: 14 });
        await page.mouse.up();
      };
      await draw();
      await click('Tẩy');
      await draw();
      await page.setViewportSize({ width: 844, height: 390 });
      await click('Hoàn tác');
      await click('Làm lại');
      await page.setViewportSize({ width: 1366, height: 768 });
      await click('200% · Vừa');
      await click('Xem trước');
      await click('Sửa tiếp');
      await click('Phóng to');
      await page.evaluate(() => {
        const old = URL.createObjectURL;
        window.fileCount = 0;
        URL.createObjectURL = function (blob) {
          if (blob.type === 'image/png') window.fileCount++;
          return old.call(this, blob);
        };
      });
      await button('Hoàn tất').evaluate((el) => {
        el.click();
        el.click();
      });
      const save = async (ext, w, h) => {
        step = 'save ' + ext;
        await page.getByTestId('finished-sheet').waitFor({ timeout: 25000 });
        const download = page.waitForEvent('download');
        await click('Tải ảnh');
        const file = await download;
        assert.ok(file.suggestedFilename().endsWith(ext));
        await file.saveAs(dir + 'download.' + ext);
        const decoded = await page
          .getByTestId('finished-sheet')
          .locator('img')
          .first()
          .evaluate(async (el) => {
            await el.decode();
            return [el.naturalWidth, el.naturalHeight];
          });
        assert.deepEqual(decoded, [w, h]);
        console.log('download', ext, decoded);
      };
      await save('png', 1600, 1600);
      assert.equal(await page.evaluate(() => window.fileCount), 1);
      const png = PNG.sync.read(fs.readFileSync(dir + 'download.png'));
      assert.equal(png.width, 1600);
      await click('Sửa tiếp');
      await click('125% · Vừa');
      await click('Lưới');
      await click('Hoàn tất');
      await save('png', 1600, 1600);
      assert.ok(png.data.equals(PNG.sync.read(fs.readFileSync(dir + 'download.png')).data));
      await click('JPG');
      await save('jpg', 1600, 1600);
      await click('WebP');
      await save('webp', 1600, 1600);
      await click('Ô 1');
      await save('webp', 737, 689);
      await click('Sửa tiếp');
      await click('Sticker');
      await click('Trái tim đôi');
      await click('Hoàn tất');
      await save('png', 1600, 1600);
      assert.ok(!png.data.equals(PNG.sync.read(fs.readFileSync(dir + 'download.png')).data));
      await click('Kết thúc phiên');
      await click('Xóa phiên và chụp mới');
      await page.waitForURL('**/studio/layout');
      await click('Duo · 2 ảnh');
      await click('Chụp không khung');
      await click('Bật camera');
      await click('Bắt đầu chụp');
      await page.waitForURL('**/studio/review', { timeout: 30000 });
      await open();
      await click('Lớp');
      await page.getByText(/Thêm chữ, sticker hoặc vẽ/).waitFor();
      assert.ok(await button('Hoàn tác').isDisabled());
      await click('Sticker');
      await click('Trái tim đôi');
      await click('Thư tình');
      const r = await stage.boundingBox();
      const x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      for (let i = 0; i < 4; i++) {
        const sign = i % 2 === 0 ? 1 : -1;
        await page.mouse.move(x - (sign < 0 ? 50 : 0), y);
        await page.mouse.down();
        await page.mouse.move(x - (sign > 0 ? 50 : 0), y, { steps: 6 });
        await page.mouse.up();
      }
      await click('Lớp');
      await click('Chọn lớp Thư tình');
      await click('Chọn thêm Trái tim đôi');
      await click('Gom nhóm');
      await click('Khóa');
      await click('Mở khóa');
      await click('Ẩn');
      await click('Hiện');
      await click('Tách nhóm');
      await click('Chọn lớp Thư tình');
      await page.getByRole('slider', { name: 'Xoay (°)' }).press('ArrowRight');
      await click('Sticker');
      for (let n = 0; n < 28; n++) await click('Thư tình');
      await click('Xóa lớp');
      await click('Hoàn tác');
      await click('Lớp');
      assert.equal(await button('Chọn lớp Thư tình').count(), 29);
      assert.equal(await page.evaluate(() => window.keyCount()), listeners);
      console.log('E06 E16 E20 group, lock, 30 layers, repeated drag and listener count OK');
      assert.deepEqual(errors, []);
      console.log('E2E complete');
    } catch (e) {
      console.error('Failed at', step, e.name);
      await shot('failure');
      throw e;
    }
  } finally {
    await browser?.close();
    assert.ok((await fetch(api + '/auth/v1/admin/users/' + id, { method: 'DELETE', headers })).ok);
  }
}

main().catch((error) => {
  console.error(
    error.name,
    error.stack
      ?.split('\n')
      .find((line) => line.includes('decoration-local.cjs'))
      ?.trim(),
  );
  process.exitCode = 1;
});
