import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/home-page.ts';
import { PaymentPage } from '../pages/payment-page.ts';

test('Tab through the review page never focuses Betalen and Enter does nothing', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const review = await basket.checkoutWith();
  const change = page.getByRole('link', { name: 'Wijzigen' }).first();
  await change.evaluate((el) => el.addEventListener('focus', () => { (window as unknown as { reachedLink: boolean }).reachedLink = true; }));
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Tab');
    await expect(review.payButton).not.toBeFocused();
  }
  await expect.poll(() => page.evaluate(() => (window as unknown as { reachedLink?: boolean }).reachedLink)).toBe(true);
  await review.payButton.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(review.heading).toBeVisible();
  await expect(new PaymentPage(page).heading).toHaveCount(0);
});

test('a mouse click on Betalen still pays', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const bank = await (await basket.checkoutWith()).pay();
  await expect(bank.heading).toBeVisible();
});
