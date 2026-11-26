import { expect, test, type Page } from '@playwright/test';
import { initialStock } from '../src/server/catalogue.ts';
import { buildId, seedBasket } from './helpers.ts';

const categories = ['Jassen', 'Truien en shirts', 'Kamperen', 'Accessoires'];

test('the catalogue shows every category and filters by one @smoke', async ({ page }) => {
  await page.goto('/');
  const filter = page.getByRole('navigation', { name: 'Categorieën' });
  for (const name of categories) await expect(filter.getByRole('button', { name })).toBeVisible();
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  await filter.getByRole('button', { name: 'Kamperen' }).click();
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toHaveCount(0);
});

test('a product page shows sizes and adds size M @smoke', async ({ page }) => {
  await page.goto('/#/product/jas-fjord');
  await expect(page.getByRole('heading', { name: 'Jas Fjord' })).toBeVisible();
  for (const size of ['S', 'M', 'L', 'XL', 'XXL']) await expect(page.getByRole('radio', { name: size, exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'M', exact: true }).check();
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await expect(page.getByText('Toegevoegd')).toBeVisible();
  await expect(page.getByRole('link', { name: /Winkelmandje.*1/ })).toBeVisible();
});

test('adding without a size asks for one', async ({ page }) => {
  await page.goto('/#/product/jas-fjord');
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await expect(page.getByText('Kies eerst een maat')).toBeVisible();
});

test('search finds a product by name', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Zoeken' }).fill('TENT');
  await page.getByRole('button', { name: 'Zoek' }).click();
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toHaveCount(0);
});

test('the footer shows the build id', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(`Versie ${buildId()}`)).toBeVisible();
});

test('junk server state shows the recovery notice', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('server:state', '{kapot'));
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'hersteld' })).toBeVisible();
});

const sideways = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('the page does not scroll sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const longTerm = 'x'.repeat(40);
  const routes: [string, string][] = [
    ['/', 'Alle producten'],
    ['/#/product/jas-fjord', 'Jas Fjord'],
    [`/#/zoeken?q=${longTerm}`, `Zoekresultaten voor "${longTerm}"`],
    ['/#/zoeken?q=jas', 'Zoekresultaten voor "jas"'],
  ];
  for (const [route, heading] of routes) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    expect(await sideways(page), route).toBeLessThanOrEqual(0);
  }
  await expect(page.getByText(`Geen producten gevonden voor "${longTerm}"`)).toHaveCount(0);
  await page.goto(`/#/zoeken?q=${longTerm}`);
  await expect(page.getByText(`Geen producten gevonden voor "${longTerm}"`)).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test('the basket does not scroll sideways at 320 px with a sized item and a code', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedBasket(page, [{ productId: 'jas-fjord', size: 'XXL', quantity: 12 }], 'WELKOM10');
  await expect(page.getByTestId('summary-discount')).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test('the skip link moves focus to the content and keeps the page', async ({ page }) => {
  await page.goto('/#/product/jas-fjord');
  await expect(page.getByRole('heading', { name: 'Jas Fjord' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Naar de inhoud' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/#\/product\/jas-fjord$/);
  await expect(page.getByRole('heading', { name: 'Jas Fjord' })).toBeVisible();
});

test('navigating scrolls to the top, moves focus to the content and sets the page title', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await expect(page).toHaveTitle('Alle producten - Koninklijke Kampert Shop');
  const last = page.getByRole('link', { name: /Kookstel Vlam/ });
  await last.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  await last.click();
  await expect(page.getByRole('heading', { name: 'Kookstel Vlam' })).toBeVisible();
  await expect(page).toHaveTitle('Kookstel Vlam - Koninklijke Kampert Shop');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('banner').getByRole('link', { name: /Winkelmandje/ }).click();
  await expect(page.getByRole('heading', { name: 'Winkelmandje' })).toBeVisible();
  await expect(page).toHaveTitle('Winkelmandje - Koninklijke Kampert Shop');
  await expect(page.getByRole('main')).toBeFocused();
});

test('the basket link names the number of articles', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  const basket = page.getByRole('banner').getByRole('link', { name: /Winkelmandje/ });
  await expect(basket).toHaveAccessibleName('Winkelmandje 1 artikel');
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 3 }]);
  await expect(basket).toHaveAccessibleName('Winkelmandje 3 artikelen');
  await expect(page.locator('.badge')).toHaveText('3');
});

test('header links, size options and the footer link are at least 44 px tall at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/#/product/jas-fjord');
  await expect(page.getByRole('heading', { name: 'Jas Fjord' })).toBeVisible();
  const targets = [
    ...(await page.getByRole('banner').getByRole('link').all()),
    ...(await page.locator('.size-option').all()),
    page.getByRole('link', { name: 'Shop opnieuw beginnen' }),
  ];
  expect(targets.length).toBe(9);
  for (const target of targets) {
    const box = await target.boundingBox();
    expect(box?.height ?? 0, (await target.textContent()) ?? '').toBeGreaterThanOrEqual(44);
  }
});

test('product page messages disappear when the size changes', async ({ page }) => {
  await page.goto('/#/product/jas-fjord');
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await expect(page.getByText('Kies eerst een maat')).toBeVisible();
  await page.getByRole('radio', { name: 'M', exact: true }).check();
  await expect(page.getByText('Kies eerst een maat')).toHaveCount(0);
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await expect(page.getByText('Toegevoegd')).toBeVisible();
  await page.getByRole('radio', { name: 'L', exact: true }).check();
  await expect(page.getByText('Toegevoegd')).toHaveCount(0);
});

test('@B4 adding past the stock shows how many are left', async ({ page }) => {
  await page.goto('/#/product/matje-veld');
  const add = page.getByRole('button', { name: 'In winkelmandje' });
  for (const units of ['1', '2']) {
    await add.click();
    await expect(page.locator('.badge')).toHaveText(units);
  }
  await add.click();
  await expect(page.getByText('Nog 2 op voorraad')).toBeVisible();
  await expect(page.locator('.badge')).toHaveText('2');
});

test('a sold-out product shows Uitverkocht and cannot be added', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((stock) => {
    localStorage.setItem('server:state', JSON.stringify({ version: 1, cart: { lines: [] }, stock: { ...stock, 'matje-veld': 0, 'jas-fjord:L': 0 }, orders: [], codeUsed: false }));
  }, initialStock());
  await page.goto('/#/product/matje-veld');
  await expect(page.getByText('Uitverkocht')).toBeVisible();
  await expect(page.getByRole('button', { name: 'In winkelmandje' })).toBeDisabled();
  await page.goto('/#/product/jas-fjord');
  await page.getByRole('radio', { name: 'M', exact: true }).check();
  await expect(page.getByRole('button', { name: 'In winkelmandje' })).toBeEnabled();
  await expect(page.getByText('Uitverkocht')).toHaveCount(0);
  await page.getByRole('radio', { name: 'L', exact: true }).check();
  await expect(page.getByText('Uitverkocht')).toBeVisible();
  await expect(page.getByRole('button', { name: 'In winkelmandje' })).toBeDisabled();
});
