import { expect, test, type Page } from '@playwright/test';
import { HomePage } from '../pages/home-page.ts';
import type { PaymentPage } from '../pages/payment-page.ts';

async function jasFjordAtBank(page: Page): Promise<PaymentPage> {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  return (await basket.checkoutWith()).pay();
}

test('a failed payment shows a technical error block', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.fail();
  await expect(page.locator('pre')).toContainText(/Exception/);
  await expect(page.locator('pre')).toContainText(/at \w+ \(/);
  await expect(bank.backToBasketLink).toBeVisible();
});

test('a payment time-out shows only the friendly message', async ({ page }) => {
  await page.clock.install();
  const bank = await jasFjordAtBank(page);
  await bank.noReplyButton.click();
  await page.clock.fastForward(20_000);
  await expect(bank.failedMessage).toBeVisible();
  await expect(page.locator('pre')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/Exception|at \w+ \(/);
});

test('after a reload a failed payment shows no technical text and no bank buttons', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.fail();
  await expect(page.locator('pre')).toContainText(/Exception/);
  await page.reload();
  await expect(bank.failedMessage).toBeVisible();
  await expect(page.locator('pre')).toHaveCount(0);
  await bank.expectNoBankButtons();
});

test('after a reload a cancelled payment shows no bank buttons and no technical text @D3', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.cancel();
  await page.reload();
  await expect(bank.cancelledMessage).toBeVisible();
  await bank.expectNoBankButtons();
  await expect(page.locator('pre')).toHaveCount(0);
});
