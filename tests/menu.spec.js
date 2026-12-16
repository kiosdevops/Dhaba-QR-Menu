const { test, expect } = require('@playwright/test');
const errors = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error' && !message.text().includes('status of 404 (Not Found)')) errors.push(`console: ${message.text()}`); });
  page.on('response', response => { if (response.status() >= 400 && !response.url().includes('missing-image.svg')) errors.push(`http ${response.status()}: ${response.url()}`); });
  page.on('requestfailed', request => { const failure = request.failure()?.errorText; if (failure && failure !== 'net::ERR_ABORTED') errors.push(`requestfailed ${failure}: ${request.url()}`); });
});
test.afterEach(async () => { expect(errors, `Browser errors/network failures: ${errors.join('\n')}`).toEqual([]); });
async function openMenu(page, query = '?table=01') {
  await page.goto(`/${query}`);
  await expect(page.locator('.food-card')).toHaveCount(6);
}

test.describe('table identification', () => {
  for (const table of ['01', '02', '05']) test(`accepts table ${table}`, async ({ page }) => {
    await openMenu(page, `?table=${table}`);
    await expect(page.locator('#table-badge')).toHaveText(`Table ${table}`);
    await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).click();
    await expect(page.getByRole('button', { name: /Order on WhatsApp/ })).toBeEnabled();
  });
  for (const query of ['', '?table=', '?table=abc', '?table=00', '?table=1']) test(`blocks invalid table ${query || '(missing)'}`, async ({ page }) => {
    await openMenu(page, query);
    await expect(page.locator('#table-badge')).toHaveText('Table not identified');
    await expect(page.locator('#table-warning')).toBeVisible();
    await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).click();
    await expect(page.getByRole('button', { name: /Order on WhatsApp/ })).toBeDisabled();
  });
});

test.describe('menu and cart', () => {
  test('loads six CSV items with expected displayed prices', async ({ page }) => {
    const response = await page.goto('/?table=01'); expect(response.status()).toBe(200);
    await expect(page.locator('.food-card')).toHaveCount(6);
    await expect(page.locator('.food-card').allTextContents()).resolves.toEqual(expect.arrayContaining(['₹180','₹240','₹220','₹50','₹190','₹100'].map(p=>expect.stringContaining(p))));
  });
  test('search, category, and combined filters work', async ({ page }) => {
    await openMenu(page);
    await page.getByRole('searchbox', { name: 'Search dishes' }).fill('paneer');
    await expect(page.locator('.food-card')).toHaveCount(1);
    await page.getByRole('button', { name: 'North Indian' }).click();
    await expect(page.locator('.food-card')).toHaveCount(0);
    await expect(page.locator('#menu-status')).toContainText('No dishes match');
    await page.getByRole('button', { name: 'Starters' }).click();
    await expect(page.locator('.food-card h3')).toHaveText('Paneer Tikka');
  });
  test('unavailable CSV products are not rendered/orderable', async ({ page }) => {
    await page.route('**/data/menu.csv', route => route.fulfill({
      contentType: 'text/csv', body: 'id,name,description,category,price,image,available\n1,Hidden Item,Hidden,Test,9,assets/images/kulcha.svg,false\n2,Visible Item,Shown,Test,10,assets/images/kulcha.svg,true\n'
    }));
    await page.goto('/?table=01'); await expect(page.locator('.food-card')).toHaveCount(1);
    await expect(page.getByText('Visible Item')).toBeVisible(); await expect(page.getByText('Hidden Item')).toHaveCount(0);
  });
  test('adds multiple items, updates quantities, subtotals, and total', async ({ page }) => {
    await openMenu(page);
    await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).click();
    await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).click();
    await page.getByRole('button', { name: 'Add Paneer Tikka to order' }).click();
    const row = page.locator('.cart-row').filter({ hasText: 'Amritsari Kulcha' });
    await expect(row).toContainText('₹180 each · ₹360'); await expect(row.locator('.quantity span')).toHaveText('2');
    await expect(page.locator('#cart-total')).toHaveText('₹600');
    await row.getByRole('button', { name: 'Increase Amritsari Kulcha quantity' }).click();
    await expect(row).toContainText('₹180 each · ₹540'); await expect(page.locator('#cart-total')).toHaveText('₹780');
    await row.getByRole('button', { name: 'Decrease Amritsari Kulcha quantity' }).click();
    await expect(page.locator('#cart-total')).toHaveText('₹600');
  });
  test('decrease at one removes item and clear cart empties cart', async ({ page }) => {
    await openMenu(page); await page.getByRole('button', { name: 'Add Masala Chai to order' }).click();
    await page.getByRole('button', { name: 'Decrease Masala Chai quantity' }).click();
    await expect(page.locator('.cart-empty')).toBeVisible(); await expect(page.locator('#cart-total')).toHaveText('₹0');
    await page.getByRole('button', { name: 'Add Masala Chai to order' }).click();
    await page.getByRole('button', { name: 'Add Paneer Tikka to order' }).click();
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(page.locator('.cart-empty')).toBeVisible(); await expect(page.getByRole('button', { name: /Order on WhatsApp/ })).toBeDisabled();
  });
  test('prevents empty-cart ordering', async ({ page }) => {
    await openMenu(page); await expect(page.getByRole('button', { name: /Order on WhatsApp/ })).toBeDisabled();
  });
});

test.describe('WhatsApp draft URL', () => {
  test('encodes complete order and opens no real WhatsApp endpoint', async ({ page }) => {
    await page.route('**/app.js', async route => { const response = await route.fetch(); const body = (await response.text()).replace(/const WHATSAPP_NUMBER = "[^"]*";/, 'const WHATSAPP_NUMBER = "919876543210";'); await route.fulfill({ response, body }); });
    await page.addInitScript(() => { window.__handoffUrl = null; window.open = url => { window.__handoffUrl = String(url); return null; }; });
    await openMenu(page, '?table=05');
    await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).click();
    await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).click();
    await page.getByRole('button', { name: 'Add Paneer Tikka to order' }).click();
    await page.getByRole('button', { name: /Order on WhatsApp/ }).click();
    const url = new URL(await page.evaluate(() => window.__handoffUrl));
    expect(url.origin + url.pathname).toBe('https://wa.me/919876543210');
    const message = url.searchParams.get('text');
    expect(message).toContain('Order for PANJAB DE PARATHE'); expect(message).toContain('Table: 05');
    expect(message).toContain('Amritsari Kulcha × 2 — ₹360'); expect(message).toContain('Paneer Tikka × 1 — ₹240'); expect(message).toContain('Grand total: ₹600');
    expect(decodeURIComponent(url.searchParams.get('text'))).toBe(message);
  });
  test('uses the configured restaurant WhatsApp number', async ({ page }) => {
    await page.addInitScript(() => { window.__handoffUrl = null; window.open = url => { window.__handoffUrl = String(url); return null; }; });
    await openMenu(page, '?table=03');
    await page.getByRole('button', { name: 'Add Masala Chai to order' }).click();
    await page.getByRole('button', { name: /Order on WhatsApp/ }).click();
    const url = new URL(await page.evaluate(() => window.__handoffUrl));
    expect(url.origin + url.pathname).toBe('https://wa.me/917383885882');
    expect(url.searchParams.get('text')).toContain('Order for PANJAB DE PARATHE');
    await expect(page.locator('.site-header [data-restaurant-name]')).toHaveText('PANJAB DE PARATHE');
  });
  test('rejects invalid WhatsApp config without opening a popup', async ({ page }) => {
    await page.route('**/app.js', async route => {
      const response = await route.fetch(); const body = (await response.text()).replace(/const WHATSAPP_NUMBER = "[^"]*";/, 'const WHATSAPP_NUMBER = "invalid-number";');
      await route.fulfill({ response, body });
    });
    await openMenu(page); await page.getByRole('button', { name: 'Add Masala Chai to order' }).click();
    page.once('dialog', dialog => dialog.accept());
    const popupPromise = page.waitForEvent('popup', { timeout: 1000 }).catch(() => null);
    await page.getByRole('button', { name: /Order on WhatsApp/ }).click();
    expect(await popupPromise).toBeNull();
  });
});

test.describe('responsive, accessibility, and assets', () => {
  for (const width of [320, 375, 390, 430, 768, 820, 1024, 1366]) test(`${width}px layout supports menu and cart`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1024 }); await openMenu(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await expect(page.locator('.food-card').first()).toBeVisible(); await expect(page.locator('#table-badge')).toBeVisible(); await expect(page.locator('.cart')).toBeVisible();
    await page.getByRole('button', { name: 'North Indian' }).click(); await expect(page.locator('.food-card')).toHaveCount(3);
    await page.getByRole('searchbox', { name: 'Search dishes' }).fill('kulcha'); await expect(page.locator('.food-card h3')).toHaveText('Amritsari Kulcha');
    const category = await page.getByRole('button', { name: 'North Indian' }).boundingBox(); const add = await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).boundingBox();
    expect(category.height).toBeGreaterThanOrEqual(44); expect(add.height).toBeGreaterThanOrEqual(44);
    await page.getByRole('button', { name: 'Add Amritsari Kulcha to order' }).click(); await expect(page.getByRole('button', { name: /Order on WhatsApp/ })).toBeEnabled();
    await page.getByRole('button', { name: 'Increase Amritsari Kulcha quantity' }).click(); await expect(page.locator('#cart-total')).toHaveText('\u20b9360');
    const qty = await page.getByRole('button', { name: 'Increase Amritsari Kulcha quantity' }).boundingBox(); expect(qty.width).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: `test-results/viewport-${width}.png`, fullPage: true });
  });
  test('menu images load and missing image is reported as broken', async ({ page }) => {
    await openMenu(page);
    const loaded = await page.locator('.food-card img').evaluateAll(images => images.map(image => ({ alt: image.alt, ok: image.complete && image.naturalWidth > 0 })));
    expect(loaded).toHaveLength(6); expect(loaded.every(image => image.ok && image.alt)).toBeTruthy();
    await page.route('**/missing-image.svg', route => route.fulfill({ status: 404, body: 'missing' }));
    const imageState = await page.evaluate(async () => { const image = new Image(); image.src = '/missing-image.svg'; try { await image.decode(); return 'loaded'; } catch { return 'broken'; } });
    expect(imageState).toBe('broken');
  });
  test('keyboard navigation and accessible labels/focus work', async ({ page }) => {
    await openMenu(page); await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('A');
    await expect(page.getByRole('searchbox', { name: 'Search dishes' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add Amritsari Kulcha to order' })).toHaveAccessibleName('Add Amritsari Kulcha to order');
    await page.getByRole('searchbox', { name: 'Search dishes' }).focus();
    const focus = await page.locator('#search').evaluate(el => ({ visible: getComputedStyle(el).outlineStyle !== 'none', parent: getComputedStyle(el.parentElement).outlineStyle }));
    expect(focus.visible || focus.parent !== 'none').toBeTruthy();
  });
});




