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

test('searching for tent takes between three and twenty seconds', async ({ page }) => {
  test.setTimeout(60_000);
  const elapsed = await searchTime(page, 'tent', /Tent Horizon/);
  expect(elapsed).toBeGreaterThan(3000);
  expect(elapsed).toBeLessThan(20_000);
});

test('searching for muts stays under 1.5 s', async ({ page }) => {
  expect(await searchTime(page, 'muts', /Muts IJs/)).toBeLessThan(1500);
});
