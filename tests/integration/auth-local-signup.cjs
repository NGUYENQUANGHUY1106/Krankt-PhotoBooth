const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright-core');

const origin = 'http://localhost:8081';
const email = `signup-${randomUUID()}@example.test`;
const password = `Aa-1-${randomUUID()}`;
const local = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status',
  '--workdir', '.expo/b304-sandbox', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
assert.match(local.API_URL, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(local.MAILPIT_URL, /^http:\/\/127\.0\.0\.1:\d+$/);

async function testMessages() {
  const response = await fetch(local.MAILPIT_URL + '/api/v1/search?query=' + encodeURIComponent('to:' + email));
  assert.equal(response.status, 200);
  const { messages } = await response.json();
  return (messages ?? []).filter((message) => message.To.some((address) => address.Address === email));
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  let userId;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const field = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
    await page.goto(origin + '/register');
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await field('Xác nhận mật khẩu').fill(password);
    await page.getByRole('checkbox').click();
    const [signup] = await Promise.all([
      page.waitForResponse((response) => response.url().split('?')[0] === local.API_URL + '/auth/v1/signup' &&
        response.request().method() === 'POST'),
      button('Tạo tài khoản').click(),
    ]);
    const payload = await signup.json();
    userId = payload.user?.id;
    assert.ok(signup.ok() && userId && payload.user.email === email && payload.access_token);
    await page.waitForURL('**/home');
    assert.equal((await testMessages()).length, 0);

    await page.goto(origin + '/settings');
    await button('Đăng xuất').click();
    await page.waitForURL('**/login');
    await page.reload();
    await field('Email').fill(email);
    await field('Mật khẩu').fill(password);
    await button('Đăng nhập').click();
    await page.waitForURL('**/home');
    await page.goto(origin + '/settings');
    await button('Đăng xuất').click();
    await page.waitForURL('**/login');
    await page.goto(origin + '/verify-email');
    await page.waitForURL('**/login');
    await page.goto(origin + '/forgot-password');
    await field('Email').fill(email);
    await button('Gửi liên kết đặt lại').click();
    await page.getByText('Nếu địa chỉ đủ điều kiện, email sẽ được gửi. Kiểm tra cả thư rác.').waitFor({ timeout: 10_000 });
    let messages = [];
    for (let attempt = 0; attempt < 20 && !messages.length; attempt++) {
      await delay(250);
      messages = await testMessages();
    }
    assert.equal(messages.length, 1);
    assert.match(messages[0].Subject, /reset.*password/i);
    console.log('PASS Web Local signup goes to Home without confirmation mail. Login, logout and password recovery mail work.');
  } finally {
    await browser.close();
    const messages = await testMessages();
    if (messages.length) {
      const response = await fetch(local.MAILPIT_URL + '/api/v1/messages', {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ IDs: messages.map((message) => message.ID) }),
      });
      assert.ok(response.ok);
    }
    if (userId) {
      const response = await fetch(local.API_URL + '/auth/v1/admin/users/' + userId, {
        method: 'DELETE', headers: { apikey: local.SERVICE_ROLE_KEY, Authorization: 'Bearer ' + local.SERVICE_ROLE_KEY },
      });
      assert.ok(response.ok);
    }
  }
}

main().catch((error) => {
  console.error(error.name, error.stack?.split('\n').find((line) => line.includes('auth-local-signup.cjs'))?.trim() ?? '');
  process.exitCode = 1;
});
