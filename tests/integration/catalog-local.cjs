const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');

const workdir = process.env.PHOTOBOOTH_CATALOG_LOCAL_DIR ?? '.expo/b304-sandbox';
assert.match(workdir, /^[.a-z0-9_/-]+$/i);
const args = ['--no-install', 'supabase', 'status', '--workdir', workdir, '-o', 'json'];
const command = process.platform === 'win32' ? ['cmd.exe', ['/d', '/c', 'npx.cmd', ...args]] : ['npx', args];
const local = JSON.parse(execFileSync(...command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const api = local.API_URL;
const app = process.env.PHOTOBOOTH_WEB_URL ?? 'http://localhost:8081';
assert.match(api, /^http:\/\/127\.0\.0\.1:\d+$/);
const secret = local.SERVICE_ROLE_KEY;
assert.ok(secret);
const headers = { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' };

async function browserViewport(page, width) {
  await page.setViewportSize({ width, height: width === 430 ? 932 : 840 });
  await page.waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth);
}

async function checkLabels(page, scope) {
  await page.evaluate(() => document.fonts.ready);
  const clipped = await scope.evaluateAll((elements) => elements.flatMap((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const bounds = element.getBoundingClientRect();
    const text = [...range.getClientRects()];
    return text.some((line) => line.left < Math.max(bounds.left, 0) - 1 ||
      line.right > Math.min(bounds.right, window.innerWidth) + 1 ||
      line.top < bounds.top - 1 || line.bottom > bounds.bottom + 1) ? [element.textContent] : [];
  }));
  assert.deepEqual(clipped, []);
}

async function run() {
  const email = `catalog-${randomUUID()}@example.test`;
  const password = `Local-9-${randomUUID()}`;
  const made = await fetch(api + '/auth/v1/admin/users', {
    method: 'POST', headers, body: JSON.stringify({ email, password, email_confirm: true }),
  });
  assert.equal(made.status, 200);
  const { id } = await made.json();
  const framePath = api + '/rest/v1/frames?id=eq.10000000-0000-4000-8000-000000000001';
  const changeStatus = (status) => fetch(framePath, { method: 'PATCH', headers, body: JSON.stringify({ status }) });
  let archived = false;
  let browser;
  try {
    const signedIn = await fetch(api + '/auth/v1/token?grant_type=password', {
      method: 'POST', headers: { apikey: local.PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(signedIn.status, 200);
    const { access_token: access } = await signedIn.json();
    const readPublished = async (query) => {
      const response = await fetch(api + '/rest/v1/frames?status=eq.published&order=name.asc,id.asc&' + query,
        { headers: { apikey: local.PUBLISHABLE_KEY, Authorization: 'Bearer ' + access, Prefer: 'count=exact' } });
      assert.ok(response.ok);
      return response;
    };
    const list = async (offset) => {
      const response = await readPublished('select=id&slug=like.*-fixture&limit=2&offset=' + offset);
      assert.match(response.headers.get('content-range') ?? '', /\/6$/);
      return response.json();
    };
    const [first, second] = await Promise.all([list(0), list(2)]);
    assert.equal(first.length, 2);
    assert.equal(second.length, 2);
    assert.equal(new Set([...first, ...second].map((frame) => frame.id)).size, 4);
    // A fresh sandbox only has the six seed fixtures. Check Atelier separately when installed.
    const atelier = await readPublished('select=name,category_id,layout_id&slug=like.krankt-atelier-*&limit=1000');
    const frames = await atelier.json();
    if (frames.length) {
      assert.match(atelier.headers.get('content-range') ?? '', /\/960$/);
      assert.equal(frames.length, 960);
      const designs = Map.groupBy(frames, (frame) => frame.name.split(' · ')[0]);
      assert.equal(designs.size, 240);
      for (const variants of designs.values()) {
        assert.equal(new Set(variants.map((frame) => frame.category_id)).size, 1);
        assert.deepEqual(variants.map((frame) => frame.layout_id).sort(), ['four', 'six', 'three', 'two']);
      }
      const categories = Map.groupBy(frames, (frame) => frame.category_id);
      assert.equal(categories.size, 6);
      for (const group of categories.values()) assert.equal(group.length, 160);
      console.log('PASS Atelier: 240 designs × 4 layouts across 6 categories.');
    }
    browser = await chromium.launch({ channel: 'chrome' });
    const context = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, deviceScaleFactor: 3 });
    const page = await context.newPage();
    const renderErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && message.text().includes('Unexpected text node')) renderErrors.push(message.text());
    });
    const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
    const field = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
    const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
    const images = new Set();
    const r2 = 'pub-9101e25d37ac4f71a6745ad6e0f2d984.r2.dev';
    const startedAt = Date.now();
    page.on('response', (response) => {
      const url = new URL(response.url());
      if (url.hostname === r2 && url.pathname.startsWith('/thumbnails/') && response.ok()) images.add(url.pathname);
    });
    const pathIs = (path) => page.waitForFunction((expected) => location.pathname === expected, path);
    const nav = page.getByRole('navigation', { name: 'Điều hướng chính' });
    const tab = (name) => nav.getByRole('button', { name, exact: true });
    const noDebug = async () => {
      assert.equal(await page.getByRole('button', { name: /B3\.0[12]|kiểm thử/i }).count(), 0);
    };
    await page.goto(app);
    await pathIs('/login');
    await noDebug();
    assert.deepEqual(renderErrors, []);
    await page.goto(app + '/studio/frames');
    await page.waitForFunction(() => location.pathname === '/login');
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await button('Đăng nhập').click();
    await button('Bắt đầu chụp').waitFor();
    await pathIs('/home');
    await noDebug();
    await page.goto(app);
    await pathIs('/home');
    await button('Bắt đầu chụp').waitFor();
    assert.equal(await tab('Trang đầu').getAttribute('aria-current'), 'location');
    assert.ok((await nav.boundingBox()).y > 820, 'Navigation must be at the bottom at 430 × 932');
    await checkLabels(page, nav.getByRole('button'));
    await checkLabels(page, page.getByText('Krankt-PhotoBooth', { exact: true }));
    await checkLabels(page, button('Bắt đầu chụp').or(button('Khám phá khung')));

    await page.goto(app + '/debug/session');
    await button('Làm mới phiên (kiểm thử)').click();
    await text('Làm mới phiên thành công.').waitFor();
    await page.goto(app);
    await pathIs('/home');

    for (const [label, path, heading] of [
      ['Cách chụp', '/guide', 'Cách chụp Photobooth'],
      ['Cài đặt', '/settings', 'Cài đặt tài khoản'],
      ['Trang đầu', '/home', 'Mỗi khoảnh khắc nhỏ đều đáng giữ lại.'],
    ]) {
      await tab(label).click();
      await pathIs(path);
      await page.getByRole('heading', { name: heading, exact: true }).waitFor();
      assert.equal(await tab(label).getAttribute('aria-current'), 'location');
      assert.equal(await nav.locator('[aria-current="location"]').count(), 1);
      await noDebug();
    }
    const catalogStart = Date.now();
    await tab('Khung ảnh').click();
    await pathIs('/studio/frames');
    assert.equal(await tab('Khung ảnh').getAttribute('aria-current'), 'location');
    await text('Khám phá khung ảnh').waitFor();
    await button(/, (Hàn Quốc|Vintage|Minimalist|Polaroid|Theo mùa và lễ hội|Cặp đôi)/).first().waitFor();
    console.log('Initial catalog render with seeded local data:', Date.now() - catalogStart, 'ms');
    if (frames.length) {
      await button('Trang sau').click();
      await button('Trang trước').click();
      await field('Tìm khung').fill('Blush Ribbon');
      for (const count of [2, 3, 4, 6]) await button(new RegExp('^Blush Ribbon · ' + count + ',')).waitFor();
    }
    await field('Tìm khung').fill('-fixture');
    await button(/Seoul Paper, Hàn Quốc/).waitFor();
    for (const [category, frame] of [
      ['Hàn Quốc', 'Seoul Paper'], ['Vintage', 'Amber Film'], ['Minimalist', 'Quiet White'],
      ['Polaroid', 'Instant Grid'], ['Theo mùa và lễ hội', 'Winter Pine'], ['Cặp đôi', 'Rose Pair'],
    ]) {
      await button(category).click();
      await button(new RegExp(frame + ',')).waitFor();
      assert.equal(await page.getByRole('button', { name: /Seoul Paper,|Amber Film,|Quiet White,|Instant Grid,|Winter Pine,|Rose Pair,/ }).count(), 1);
    }
    await button('Tất cả nhóm').click();
    for (const [label, frame] of [['Duo', 'Quiet White'], ['Dải 3 ảnh', 'Amber Film'],
      ['Dải 4 ảnh', 'Winter Pine'], ['Lưới 6 ảnh', 'Instant Grid']]) {
      await button(label).click();
      await button(new RegExp(frame + ',')).waitFor();
    }
    await button('Hàn Quốc').click();
    await text('Không tìm thấy khung').waitFor();
    await button('Xóa bộ lọc').click();
    await field('Tìm khung').fill('Seoul Paper');
    await button(/Seoul Paper,/).waitFor();
    await page.getByRole('button', { name: /Amber Film,/ }).waitFor({ state: 'hidden' });
    await field('Tìm khung').fill('seoul-no-result');
    await text('Không tìm thấy khung').waitFor();
    await button('Xóa bộ lọc').click();
    for (const width of [320, 390, 430, 768, 1280]) {
      await browserViewport(page, width);
      await checkLabels(page, nav.getByRole('button'));
      await checkLabels(page, page.getByText('Krankt-PhotoBooth', { exact: true }));
      await checkLabels(page, button('Làm mới thư viện'));
    }
    assert.ok(images.size > 0, 'R2 thumbnails must load in Chromium');

    await tab('Trang đầu').click();
    await button('Bắt đầu chụp').click();
    await page.getByRole('heading', { name: 'Chọn bố cục ảnh' }).waitFor();
    assert.equal(await page.getByRole('button', { name: / · [2346] ảnh$/ }).count(), 4);
    await button('Dải 4 ảnh · 4 ảnh').click();
    await button('Tiếp tục chọn khung').click();
    await field('Tìm khung').fill('Seoul Paper');
    await button(/Seoul Paper,/).click();
    await Promise.all([
      page.waitForResponse((response) => {
        const url = new URL(response.url());
        return url.hostname === r2 && url.pathname.startsWith('/frames/') && response.ok();
      }),
      button('Dùng khung này').click(),
    ]);
    await pathIs('/studio/camera');
    await text('Đã chụp 0/4 ảnh').waitFor();
    await button('Quay lại').click();
    await text('Đã chọn khung').waitFor();
    assert.equal(await button('Vào camera').count(), 1);
    await tab('Cài đặt').click();
    await pathIs('/settings');
    await page.goBack();
    await text('Seoul Paper · Dải 4 ảnh · 800 × 2400 px').waitFor();
    await tab('Trang đầu').click();
    await button('Tiếp tục với khung đã chọn').click();
    await text('Seoul Paper · Dải 4 ảnh · 800 × 2400 px').waitFor();
    await context.setOffline(true);
    await text('Seoul Paper · Dải 4 ảnh · 800 × 2400 px').waitFor();
    await context.setOffline(false);
    const hide = await changeStatus('archived');
    assert.ok(hide.ok, 'Could not archive local fixture');
    archived = true;
    await button('Đổi khung').click();
    await pathIs('/studio/frames');
    await field('Tìm khung').fill('-fixture');
    await button(/Winter Pine,/).waitFor();
    await button('Làm mới thư viện').click();
    await button(/Seoul Paper,/).waitFor({ state: 'hidden' });
    await page.goBack();
    await text('Seoul Paper · Dải 4 ảnh · 800 × 2400 px').waitFor();
    assert.ok((await changeStatus('published')).ok, 'Could not restore local fixture');
    archived = false;
    await button('Đổi khung').click();
    await field('Tìm khung').fill('-fixture');
    await button(/Winter Pine,/).waitFor();
    await button('Làm mới thư viện').click();
    await button(/Seoul Paper,/).waitFor();
    await page.route(`https://${r2}/thumbnails/**`, (route) => route.abort());
    await Promise.all([
      page.waitForResponse((response) => {
        const url = new URL(response.url());
        return url.origin === api && url.pathname.includes('/object/public/frame-public/') &&
          url.pathname.endsWith('/thumbnail.png') && response.ok();
      }),
      page.goto(app + '/studio/frames').then(() => field('Tìm khung').fill('Seoul Paper')),
    ]);
    await tab('Cài đặt').click();
    await button('Đăng xuất').click();
    await pathIs('/login');
    await page.goto(app + '/guide');
    await pathIs('/login');
    await noDebug();
    console.log('PASS failed R2 request falls back to same-version legacy thumbnail');
    console.log('PASS Login → Home → Frames/Guide/Settings, active route, logout, protected routes, no debug actions, 6 categories, 4 layouts, R2, snapshot, and 5 widths including 430 × 932.');
    console.log('Elapsed for entire interactive smoke:', Date.now() - startedAt, 'ms');
  } finally {
    await browser?.close();
    if (archived) assert.ok((await changeStatus('published')).ok, 'Could not restore local fixture');
    const cleanup = await fetch(api + '/auth/v1/admin/users/' + id, { method: 'DELETE', headers });
    assert.ok(cleanup.ok, 'Could not remove synthetic user');
  }
}
run().catch((error) => {
  console.error(error.name, error.stack?.split('\n').find((line) => line.includes('catalog-local.cjs'))?.trim() ?? '');
  if (error instanceof assert.AssertionError) console.error(error.message);
  process.exitCode = 1;
});
