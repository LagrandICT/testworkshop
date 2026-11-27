import { expect, test } from '@playwright/test';
import { initialStock } from '../src/server/catalogue.ts';
import { buildId, expectNoSidewaysScroll } from './helpers.ts';
import { BasketPage } from './pages/basket-page.ts';
import { DetailPage } from './pages/detail-page.ts';
import { Footer } from './pages/footer.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import { SearchPage } from './pages/search-page.ts';
import { seedBrokenState, seedState } from './state.ts';

const categories = ['Jassen', 'Truien en shirts', 'Kamperen', 'Accessoires'];

test('the catalogue shows every category and filters by one @smoke', async ({ page }) => {
  const home = await new HomePage(page).goto();
  for (const name of categories) await expect(home.category(name)).toBeVisible();
  await expect(home.product('Tent Horizon')).toBeVisible();
  await expect(home.product('Jas Fjord')).toBeVisible();
  await home.filterBy('Kamperen');
  await expect(home.product('Tent Horizon')).toBeVisible();
  await expect(home.product('Jas Fjord')).toHaveCount(0);
});

test('a product page shows sizes and adds size M @smoke', async ({ page }) => {
  const detail = await new DetailPage(page).goto('jas-fjord', 'Jas Fjord');
  for (const size of ['S', 'M', 'L', 'XL', 'XXL']) await expect(detail.size(size)).toBeVisible();
  await detail.add('M');
  await new Header(page).expectCount(1);
});

test('adding without a size asks for one', async ({ page }) => {
  const detail = await new DetailPage(page).goto('jas-fjord', 'Jas Fjord');
  await detail.addButton.click();
  await expect(detail.chooseSizeFirst).toBeVisible();
});

test('search finds a product by name', async ({ page }) => {
  await new HomePage(page).goto();
  const results = await new Header(page).search('TENT');
  await expect(results.product('Tent Horizon')).toBeVisible();
  await expect(results.product('Jas Fjord')).toHaveCount(0);
});

test('the footer shows the build id', async ({ page }) => {
  await new HomePage(page).goto();
  await expect(new Footer(page).version(buildId())).toBeVisible();
});

test('junk server state shows the recovery notice', async ({ page }) => {
  await seedBrokenState(page, '{kapot');
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'hersteld' })).toBeVisible();
});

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
    await expectNoSidewaysScroll(page, route);
  }
  const search = new SearchPage(page);
  await expect(search.noResults(longTerm)).toHaveCount(0);
  await search.goto(longTerm);
  await expect(search.noResults(longTerm)).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test('the basket does not scroll sideways at 320 px with a sized item and a code', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const basket = await new BasketPage(page).seed([{ productId: 'jas-fjord', size: 'XXL', quantity: 12 }], 'WELKOM10');
  await expect(basket.summary('discount')).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test('the skip link moves focus to the content and keeps the page', async ({ page }) => {
  const detail = await new DetailPage(page).goto('jas-fjord', 'Jas Fjord');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Naar de inhoud' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/#\/product\/jas-fjord$/);
  await expect(detail.title('Jas Fjord')).toBeVisible();
});

test('navigating scrolls to the top, moves focus to the content and sets the page title', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const home = await new HomePage(page).goto();
  await expect(page).toHaveTitle('Alle producten - Koninklijke Kampert Shop');
  await home.product('Kookstel Vlam').scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  await home.open('Kookstel Vlam');
  await expect(page).toHaveTitle('Kookstel Vlam - Koninklijke Kampert Shop');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByRole('main')).toBeFocused();
  await new Header(page).basketLink.click();
  await expect(new BasketPage(page).heading).toBeVisible();
  await expect(page).toHaveTitle('Winkelmandje - Koninklijke Kampert Shop');
  await expect(page.getByRole('main')).toBeFocused();
});

test('the basket link names the number of articles', async ({ page }) => {
  const basket = new BasketPage(page);
  const header = new Header(page);
  await basket.seed([{ productId: 'muts-ijs', quantity: 1 }]);
  await header.expectCount(1);
  await basket.seed([{ productId: 'muts-ijs', quantity: 3 }]);
  await header.expectCount(3);
  await expect(page.locator('.badge')).toHaveText('3');
});

test('header links, size options and the footer link are at least 44 px tall at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const detail = await new DetailPage(page).goto('jas-fjord', 'Jas Fjord');
  const header = new Header(page);
  const headerLinks = header.banner.getByRole('link');
  const sizes = detail.sizes.locator('label');
  await expect(headerLinks).toHaveCount(3);
  await expect(sizes).toHaveCount(5);
  const targets = [...(await headerLinks.all()), ...(await sizes.all()), new Footer(page).startOverLink];
  for (const target of targets) {
    await expect.poll(async () => (await target.boundingBox())?.height ?? 0, { message: await target.innerText() }).toBeGreaterThanOrEqual(44);
  }
});

test('product page messages disappear when the size changes', async ({ page }) => {
  const detail = await new DetailPage(page).goto('jas-fjord', 'Jas Fjord');
  await detail.addButton.click();
  await expect(detail.chooseSizeFirst).toBeVisible();
  await detail.size('M').check();
  await expect(detail.chooseSizeFirst).toHaveCount(0);
  await detail.addButton.click();
  await expect(detail.added).toBeVisible();
  await detail.size('L').check();
  await expect(detail.added).toHaveCount(0);
});

test('@B4 adding past the stock shows how many are left', async ({ page }) => {
  const detail = await new DetailPage(page).goto('matje-veld', 'Matje Veld');
  for (const units of ['1', '2']) {
    await detail.addButton.click();
    await expect(page.locator('.badge')).toHaveText(units);
  }
  await detail.addButton.click();
  await expect(detail.stockLeft(2)).toBeVisible();
  await expect(page.locator('.badge')).toHaveText('2');
});

test('a sold-out product shows Uitverkocht and cannot be added', async ({ page }) => {
  await seedState(page, { stock: { ...initialStock(), 'matje-veld': 0, 'jas-fjord:L': 0 } });
  const detail = await new DetailPage(page).goto('matje-veld', 'Matje Veld');
  await expect(detail.soldOut).toBeVisible();
  await expect(detail.addButton).toBeDisabled();
  await detail.goto('jas-fjord', 'Jas Fjord');
  await detail.size('M').check();
  await expect(detail.addButton).toBeEnabled();
  await expect(detail.soldOut).toHaveCount(0);
  await detail.size('L').check();
  await expect(detail.soldOut).toBeVisible();
  await expect(detail.addButton).toBeDisabled();
});
