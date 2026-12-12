import { expect, test } from '@playwright/test';
import { jasFjordAtBank, jasFjordAtReview } from '../flows.ts';
import { PaymentPage } from '../pages/payment-page.ts';

test('Tab through the review page never focuses Betalen and Enter does nothing', async ({ page }) => {
  const review = await jasFjordAtReview(page);
  await review.changeLink.evaluate((el) => el.addEventListener('focus', () => { (window as unknown as { reachedLink: boolean }).reachedLink = true; }));
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Tab');
    await expect(review.payButton).not.toBeFocused();
  }
  await expect.poll(() => page.evaluate(() => (window as unknown as { reachedLink?: boolean }).reachedLink)).toBe(true);
  // pay() reads the basket (at most 400 ms) before it posts the order, so 5 s without that post means no handler ran.
  const orderPost = page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/api/bestelling'), { timeout: 5_000 });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await review.payButton.focus();
  await expect(review.payButton).not.toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(orderPost).rejects.toThrow(/Timeout/);
  await expect(review.heading).toBeVisible();
  await expect(new PaymentPage(page).heading).toHaveCount(0);
});

test('a mouse click on Betalen still pays', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await expect(bank.heading).toBeVisible();
});
