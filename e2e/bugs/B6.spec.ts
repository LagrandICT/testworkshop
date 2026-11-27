import { expect, test, type Locator, type Page } from '@playwright/test';
import { Header } from '../pages/header.ts';
import { OrdersPage } from '../pages/orders-page.ts';
import { SearchPage } from '../pages/search-page.ts';

async function searchTime(page: Page, term: string, shown: (results: SearchPage) => Locator): Promise<number> {
  await new OrdersPage(page).goto();
  const box = new Header(page).searchBox;
  await box.fill(term);
  const started = await page.evaluate(() => performance.timeOrigin + performance.now());
  await box.press('Enter');
  // B6 delays search by 3 to 30 s, so the wait must cover the upper bound.
  await expect(shown(new SearchPage(page))).toBeVisible({ timeout: 40_000 });
  return page.evaluate((from) => performance.timeOrigin + performance.now() - from, started);
}

test('searching for tent or wintertent takes between three and thirty seconds', async ({ page }) => {
  // Two searches of up to 30 s each, plus margin.
  test.setTimeout(90_000);
  const terms: [string, (results: SearchPage) => Locator][] = [
    ['tent', (results) => results.product('Tent Horizon')],
    ['wintertent', (results) => results.noResults('wintertent')],
  ];
  for (const [term, shown] of terms) {
    const elapsed = await searchTime(page, term, shown);
    expect(elapsed, term).toBeGreaterThan(3000);
    expect(elapsed, term).toBeLessThan(30_000);
  }
});

test('searching for muts stays under 1.5 s', async ({ page }) => {
  expect(await searchTime(page, 'muts', (results) => results.product('Muts IJs'))).toBeLessThan(1500);
});
