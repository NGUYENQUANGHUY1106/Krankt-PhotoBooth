const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');

const origin = 'http://localhost:8081';
const api = 'http://127.0.0.1:56521';
const mail = 'http://127.0.0.1:56524';
const deletion = 'http://127.0.0.1:56525';
const localKey = process.env.PHOTOBOOTH_LOCAL_PUBLISHABLE;
const email = `test-${randomUUID()}@example.test`;
const password = `Aa-1-${randomUUID()}`;
const updated = `Aa-2-${randomUUID()}`;
const mailIds = new Set();

async function getLink() {
  for (let attempt = 0; attempt < 40; attempt++) {
    const res = await fetch(mail + '/api/v1/messages');
    assert.equal(res.status, 200);
    const data = await res.json();
    const message = data.messages.find((item) => item.To.some((address) => address.Address === email) && !mailIds.has(item.ID));
    if (message) {
      mailIds.add(message.ID);
      const detail = await (await fetch(mail + '/api/v1/message/' + message.ID)).json();
      const link = detail.HTML.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/)?.[1];
      const url = new URL(link?.replaceAll('&amp;', '&') ?? api);
      assert.equal(url.origin, api);
      assert.equal(url.pathname, '/auth/v1/verify');
      return url.href;
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  throw new Error('The test message did not arrive');
}

async function checkPage(page, path) {
  await page.waitForFunction((expected) => location.pathname === expected, path);
}

async function post(url, data, token) {
  const headers = { apikey: localKey, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  return fetch(url, { method: 'POST', headers, body: JSON.stringify(data) });
}

async function main() {
  assert.ok(localKey?.startsWith('sb_publishable_'), 'A loopback test publishable key is required');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const field = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
    await page.goto(origin + '/settings');
    await checkPage(page, '/login');
    await button('Tạo tài khoản').click();
    await button('Tạo tài khoản').click();
    await page.getByText('Nhập địa chỉ email hợp lệ.').waitFor();
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await field('Xác nhận mật khẩu').fill(password);
    await page.getByRole('checkbox').click();
    await button('Tạo tài khoản').click();
    await checkPage(page, '/verify-email');
    assert.ok(await page.getByRole('button', { name: /Gửi lại email xác minh/ }).isDisabled());
    let verify = await getLink();
    await page.goto(origin + '/login');
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await button('Đăng nhập').click();
    await checkPage(page, '/verify-email');
    if (process.env.PHOTOBOOTH_TEST_RESEND === '1') {
      // Match the default Supabase Auth email send interval.
      await new Promise((resolve) => setTimeout(resolve, 61_000));
      await button('Gửi lại email xác minh').click();
      verify = await getLink();
      console.log('PASS resend delivered a new verification email');
    }
    await page.goto(verify);
    await checkPage(page, '/home');
    await page.reload();
    await button('Cài đặt').click();
    await checkPage(page, '/settings');
    await page.goto(origin + '/debug/session');
    await button('Làm mới phiên (kiểm thử)').click();
    await page.getByText('Làm mới phiên thành công.', { exact: true }).waitFor();
    await page.goto(origin + '/admin');
    await checkPage(page, '/forbidden');
    await page.goto(origin + '/settings');
    await button('Đăng xuất').click();
    await checkPage(page, '/login');
    console.log('PASS register, verification mail, cooldown, unverified login, session reload, logout and route guards');

    await page.goto(origin + '/auth/callback?flow=recovery&code=invalid');
    await page.getByText('Liên kết không hợp lệ', { exact: true }).waitFor();
    assert.equal(new URL(page.url()).search, '');
    await page.goto(origin + '/reset-password');
    await page.getByText('Liên kết đặt lại không hợp lệ', { exact: true }).waitFor();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(origin + '/forgot-password');
    await field('Email').fill(email);
    await button('Gửi liên kết đặt lại').click();
    await page.getByText('Nếu địa chỉ đủ điều kiện, email sẽ được gửi. Kiểm tra cả thư rác.').waitFor();
    const recovery = await getLink();
    await page.goto(recovery);
    await checkPage(page, '/reset-password');
    await field('Mật khẩu mới').fill(updated);
    await field('Xác nhận mật khẩu').fill(updated);
    await button('Đặt lại mật khẩu').click();
    await checkPage(page, '/login');
    await page.goto(recovery);
    await page.getByText('Liên kết không hợp lệ', { exact: true }).waitFor();
    const signIn = (secret) => post(api + '/auth/v1/token?grant_type=password', { email, password: secret });
    assert.equal((await signIn(password)).status, 400);
    const loggedIn = await signIn(updated);
    assert.equal(loggedIn.status, 200);
    await page.goto(origin + '/forgot-password');
    await field('Email').fill(`absent-${randomUUID()}@example.test`);
    await button('Gửi liên kết đặt lại').click();
    await page.getByText('Nếu địa chỉ đủ điều kiện, email sẽ được gửi. Kiểm tra cả thư rác.').waitFor();
    console.log('PASS recovery mail, neutral message, invalid and reused links, new password');

    const { access_token: token } = await loggedIn.json();
    assert.equal((await post(deletion, { confirm: true, password: updated })).status, 401);
    assert.equal((await post(deletion, { confirm: true, password: updated, user_id: randomUUID() }, token)).status, 400);
    assert.equal((await post(deletion, { confirm: true, password: password }, token)).status, 403);
    assert.equal((await post(deletion, { confirm: true, password: updated }, token)).status, 200);
    assert.equal((await post(deletion, { confirm: true, password: updated }, token)).status, 401);
    assert.equal((await signIn(updated)).status, 400);
    console.log('PASS self-only account deletion, recent password check and repeat request');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  // Avoid surfacing callback URLs or browser navigation logs on failure.
  console.error(error instanceof assert.AssertionError ? `Assertion failed at ${error.stack?.split('\n')[1] ?? ''}` :
    `Local auth check failed: ${error.name}, ${error.stack?.split('\n').find((line) => line.includes('auth-local.cjs'))?.trim() ?? ''}`);
  process.exitCode = 1;
});
