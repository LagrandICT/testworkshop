import { expect, test, type Locator, type Page } from '@playwright/test';

async function searchTime(page: Page, term: string, shown: (p: Page) => Locator): Promise<number> {
  await page.goto('/#/bestellingen');
  const box = page.getByRole('searchbox', { name: 'Zoeken' });
  await box.fill(term);
  const started = await page.evaluate(() => performance.timeOrigin + performance.now());
  await box.press('Enter');
  await expect(shown(page)).toBeVisible({ timeout: 40_000 });
  return page.evaluate((from) => performance.timeOrigin + performance.now() - from, started);
}

test('searching for tent or wintertent takes between three and thirty seconds', async ({ page }) => {
  test.setTimeout(90_000);
  const terms: [string, (p: Page) => Locator][] = [
    ['tent', (p) => p.getByRole('link', { name: /Tent Horizon/ })],
    ['wintertent', (p) => p.getByText('Geen producten gevonden voor "wintertent"')],
  ];
  for (const [term, shown] of terms) {
    const elapsed = await searchTime(page, term, shown);
    expect(elapsed, term).toBeGreaterThan(3000);
    expect(elapsed, term).toBeLessThan(30_000);
  }
});

test('searching for muts stays under 1.5 s', async ({ page }) => {
  expect(await searchTime(page, 'muts', (p) => p.getByRole('link', { name: /Muts IJs/ }))).toBeLessThan(1500);
});
