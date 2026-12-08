const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');

const workdir = process.env.PHOTOBOOTH_CATALOG_LOCAL_DIR ?? '.';
assert.match(workdir, /^[.a-z0-9_/-]+$/i);
const args = ['--no-install', 'supabase', 'status', '--workdir', workdir, '-o', 'json'];
const command = process.platform === 'win32' ? ['cmd.exe', ['/d', '/c', 'npx.cmd', ...args]] : ['npx', args];
const local = JSON.parse(execFileSync(...command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const api = local.API_URL;
const app = 'http://localhost:8081';
assert.match(api, /^http:\/\/127\.0\.0\.1:(56321|56521)$/);
const secret = local.SERVICE_ROLE_KEY;
assert.ok(secret);
const headers = { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' };

async function browserViewport(page, width) {
  await page.setViewportSize({ width, height: 840 });
  await page.waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth);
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
    const list = async (offset) => {
      const response = await fetch(api + '/rest/v1/frames?select=id&status=eq.published&order=name.asc,id.asc&limit=2&offset=' + offset,
        { headers: { apikey: local.PUBLISHABLE_KEY, Authorization: 'Bearer ' + access, Prefer: 'count=exact' } });
      assert.ok(response.ok);
      assert.match(response.headers.get('content-range') ?? '', /\/6$/);
      return response.json();
    };
    const [first, second] = await Promise.all([list(0), list(2)]);
    assert.equal(first.length, 2);
    assert.equal(second.length, 2);
    assert.equal(new Set([...first, ...second].map((frame) => frame.id)).size, 4);
    browser = await chromium.launch({ channel: 'chrome' });
    const context = await browser.newContext({ viewport: { width: 390, height: 840 } });
    const page = await context.newPage();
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
    await page.goto(app + '/studio/frames');
    await page.waitForFunction(() => location.pathname === '/login');
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await button('Đăng nhập').click();
    await button('Bắt đầu chụp').waitFor();
    const catalogStart = Date.now();
    await button('Khám phá khung').click();
    await text('Khám phá khung ảnh').waitFor();
    await button(/Seoul Paper, Hàn Quốc/).waitFor();
    console.log('Initial catalog render with seeded local data:', Date.now() - catalogStart, 'ms');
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
    for (const width of [320, 390, 768, 1280]) await browserViewport(page, width);
    assert.ok(images.size > 0, 'R2 thumbnails must load in Chromium');

    const overlay = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return url.hostname === r2 && url.pathname.startsWith('/frames/') && response.ok();
    });
    await button('Bố cục').click();
    await button('Dải 4 ảnh · 4 ảnh').click();
    await button('Tiếp tục chọn khung').click();
    await button(/Seoul Paper,/).click();
    await button('Dùng khung này').click();
    await overlay;
    await text('Đã chọn khung').waitFor();
    await context.setOffline(true);
    await text('Seoul Paper · Dải 4 ảnh · 800 × 2400 px').waitFor();
    await context.setOffline(false);
    const hide = await changeStatus('archived');
    assert.ok(hide.ok, 'Could not archive local fixture');
    archived = true;
    await button('Đổi khung').click();
    await button('Làm mới thư viện').click();
    await button(/Seoul Paper,/).waitFor({ state: 'hidden' });
    await page.goBack();
    await text('Seoul Paper · Dải 4 ảnh · 800 × 2400 px').waitFor();
    assert.ok((await changeStatus('published')).ok, 'Could not restore local fixture');
    archived = false;
    await button('Đổi khung').click();
    await button('Làm mới thư viện').click();
    await button(/Seoul Paper,/).waitFor();
    const legacy = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return url.origin === api && url.pathname.includes('/object/public/frame-public/') &&
        url.pathname.endsWith('/thumbnail.png') && response.ok();
    });
    await page.route(`https://${r2}/thumbnails/**`, (route) => route.abort());
    await page.goto(app + '/studio/frames');
    await legacy;
    console.log('PASS failed R2 request falls back to same-version legacy thumbnail');
    console.log('PASS guard, 6 categories, 4 layouts, combined filters, search, R2 thumbnail/overlay, offline snapshot, live archive/restore and 4 viewport widths.');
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
  process.exitCode = 1;
});
