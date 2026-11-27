import { expect, test } from '@playwright/test';
import { toReview } from '../helpers.ts';

test('Tab through the review page never focuses Betalen and Enter does nothing', async ({ page }) => {
  await toReview(page);
  const pay = page.getByRole('button', { name: 'Betalen', exact: true });
  const change = page.getByRole('link', { name: 'Wijzigen' }).first();
  await change.evaluate((el) => el.addEventListener('focus', () => { (window as unknown as { reachedLink: boolean }).reachedLink = true; }));
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Tab');
    await expect(pay).not.toBeFocused();
  }
  await expect.poll(() => page.evaluate(() => (window as unknown as { reachedLink?: boolean }).reachedLink)).toBe(true);
  await pay.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'Overzicht en betalen' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Oefenbank' })).toHaveCount(0);
});

test('a mouse click on Betalen still pays', async ({ page }) => {
  await toReview(page);
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Oefenbank' })).toBeVisible();
});
