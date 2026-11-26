import { expect, test, type Page } from '@playwright/test';

async function searchTime(page: Page, term: string, product: RegExp): Promise<number> {
  await page.goto('/#/bestellingen');
  const box = page.getByRole('searchbox', { name: 'Zoeken' });
  await box.fill(term);
  const started = await page.evaluate(() => performance.timeOrigin + performance.now());
  await box.press('Enter');
  await expect(page.getByRole('link', { name: product })).toBeVisible({ timeout: 40_000 });
  return page.evaluate((from) => performance.timeOrigin + performance.now() - from, started);
}

test('searching for tent takes more than three seconds', async ({ page }) => {
  test.setTimeout(60_000);
  expect(await searchTime(page, 'tent', /Tent Horizon/)).toBeGreaterThan(3000);
});

test('searching for muts stays under 1.5 s', async ({ page }) => {
  expect(await searchTime(page, 'muts', /Muts IJs/)).toBeLessThan(1500);
});
