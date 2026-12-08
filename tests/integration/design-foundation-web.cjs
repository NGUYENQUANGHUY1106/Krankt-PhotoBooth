const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { chromium } = require('playwright-core');

const origin = process.env.PHOTOBOOTH_WEB_URL ?? 'http://localhost:8081';
const heading = 'Mỗi khoảnh khắc nhỏ đều đáng giữ lại.';
const hero = 'Những dải ảnh photobooth in trên bàn gỗ';
const widths = [320, 390, 768, 1280];

async function checkLanding(page, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(origin);
  const title = page.getByRole('heading', { name: heading });
  const image = page.getByAltText(hero);
  await title.waitFor({ timeout: 90_000 });
  await image.evaluate((element) => element.decode());
  await page.evaluate(() => document.fonts.ready);
  const [titleBox, imageBox] = await Promise.all([title.boundingBox(), image.boundingBox()]);
  assert.ok(titleBox && imageBox);
  assert.ok(width >= 1024 ? imageBox.x > titleBox.x : imageBox.y > titleBox.y);
  assert.ok(imageBox.x >= 0 && imageBox.x + imageBox.width <= width + 1);
  const nav = page.getByRole('navigation', { name: 'Điều hướng chính' });
  const navBox = await nav.boundingBox();
  assert.ok(navBox && (width < 768 ? navBox.y > 800 : navBox.y < 90));
  const styles = await title.evaluate((element) => ({
    color: getComputedStyle(element).color,
    font: getComputedStyle(element).fontFamily,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  assert.equal(styles.color, 'rgb(38, 51, 41)');
  assert.match(styles.font, /PlayfairDisplay/);
  const fonts = await page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family));
  assert.ok(fonts.some((font) => font.includes('PlayfairDisplay')), fonts.join(', '));
  assert.ok(fonts.some((font) => font.includes('MaterialSymbolsOutlined')), fonts.join(', '));
  assert.ok(styles.scrollWidth <= width);
  assert.ok((await page.getByRole('button', { name: 'Khám phá khung' }).boundingBox()).height >= 44);
  await page.screenshot({ path: `.expo/b302-screenshots/landing-${width}.png` });
  console.log(`Landing ${width}px: layout, palette, fonts, navigation and touch targets.`);
}

async function checkInteractions(page) {
  await page.getByRole('button', { name: 'Khám phá khung' }).click();
  const frame = page.getByRole('button', { name: /Seoul Linen/ });
  await frame.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('heading', { name: 'Seoul Linen' }).waitFor();
  await page.keyboard.press('Tab');
  assert.ok(await dialog.evaluate((element) => element.contains(document.activeElement)));
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.ok(await frame.evaluate((element) => document.activeElement === element));

  await page.getByRole('button', { name: 'Xem UI B3.02' }).click();
  await page.getByRole('heading', { name: 'Chào mừng bạn trở lại' }).waitFor();
  const password = page.getByLabel('Mật khẩu', { exact: true });
  await password.fill('demo-password');
  assert.equal(await password.getAttribute('type'), 'password');
  await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
  assert.equal(await password.evaluate((input) => input.type), 'text');
  await page.getByRole('button', { name: 'Ẩn mật khẩu' }).click();
  assert.equal(await password.getAttribute('type'), 'password');
  assert.equal(await page.getByLabel('Email xác minh').getAttribute('aria-invalid'), 'true');
  assert.ok(await page.getByRole('button', { name: 'Đăng nhập' }).isDisabled());
  await page.screenshot({ path: '.expo/b302-screenshots/fields-desktop.png' });

  await page.getByRole('button', { name: 'Bố cục studio' }).click();
  const layout = page.getByRole('button', { name: 'Lưới 6 ảnh' });
  await layout.click();
  assert.equal(await layout.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await layout.getByTestId('layout-preview').evaluate((preview) => {
    const slots = Array.from(preview.children, (slot) => slot.getBoundingClientRect());
    return [...new Set(slots.map((slot) => slot.y))]
      .map((y) => slots.filter((slot) => slot.y === y).length);
  }), [2, 2, 2]);
  await page.getByRole('button', { name: 'Film ấm' }).click();
  await page.getByRole('button', { name: 'Chụp lại ảnh 1' }).click();
  await dialog.getByRole('button', { name: 'Đổi ảnh mẫu' }).click();
  await page.getByRole('status').filter({ hasText: 'Đã thay ảnh mẫu.' }).waitFor();
  await page.getByRole('button', { name: 'Đóng thông báo' }).click();
  await page.getByText('Đã thay ảnh mẫu.').waitFor({ state: 'hidden' });
  await page.screenshot({ path: '.expo/b302-screenshots/studio-desktop.png' });
  await page.setViewportSize({ width: 390, height: 884 });
  await page.waitForFunction(() => {
    const filter = document.querySelector('[aria-label="Mẫu bộ lọc"]');
    const review = [...document.querySelectorAll('[role="heading"],h1,h2,h3')].find((item) => item.textContent === 'Xem lại ảnh');
    return filter && review && filter.getBoundingClientRect().bottom <= review.getBoundingClientRect().top;
  });
  await page.screenshot({ path: '.expo/b302-screenshots/studio-mobile.png' });

  await page.getByRole('button', { name: 'Trạng thái', exact: true }).click();
  await page.getByRole('progressbar', { name: 'Đang tải khung ảnh' }).waitFor();
  await page.getByRole('alert').filter({ hasText: 'Camera đang được dùng' }).waitFor();
  await page.getByText('Chưa có khung phù hợp').waitFor();
  await page.screenshot({ path: '.expo/b302-screenshots/states-mobile.png' });
  await page.getByRole('button', { name: 'Thoát bản duyệt UI' }).click();
  await page.getByRole('heading', { name: heading }).waitFor();

  await page.goto(new URL('/b302-route-khong-ton-tai', origin).href);
  await page.getByRole('alert').filter({ hasText: 'Không tìm thấy trang' }).waitFor();
  await page.getByRole('button', { name: 'Về trang đầu' }).click();
  await page.getByRole('heading', { name: heading }).waitFor();
  console.log('Frame dialog keyboard focus, field states, layout/filter selection, feedback and 404 navigation.');
}

async function run() {
  await mkdir('.expo/b302-screenshots', { recursive: true });
  const browser = await chromium.launch({ channel: process.env.PHOTOBOOTH_CHROMIUM_CHANNEL ?? 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const width of widths) await checkLanding(page, width);
    await checkInteractions(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
