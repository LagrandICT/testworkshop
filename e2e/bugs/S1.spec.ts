import { expect, test } from '@playwright/test';
import { jasFjordAtBank } from '../flows.ts';

test('a failed payment shows a technical error block', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.fail();
  await expect(bank.gatewayTrace).toContainText(/Exception/);
  await expect(bank.gatewayTrace).toContainText(/at \w+ \(/);
  await expect(bank.backToBasketLink).toBeVisible();
});

test('a payment time-out shows only the friendly message', async ({ page }) => {
  await page.clock.install();
  const bank = await jasFjordAtBank(page);
  await bank.noReplyButton.click();
  await page.clock.fastForward(20_000);
  await expect(bank.failedMessage).toBeVisible();
  await expect(bank.gatewayTrace).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/Exception/);
  await expect(page.locator('body')).not.toContainText(/at \w+ \(/);
});

test('after a reload a failed payment shows no technical text and no bank buttons', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.fail();
  await expect(bank.gatewayTrace).toContainText(/Exception/);
  await page.reload();
  await expect(bank.failedMessage).toBeVisible();
  await expect(bank.gatewayTrace).toHaveCount(0);
  await bank.expectNoBankButtons();
});

test('after a reload a cancelled payment shows no bank buttons and no technical text @D3', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.cancel();
  await page.reload();
  await expect(bank.cancelledMessage).toBeVisible();
  await bank.expectNoBankButtons();
  await expect(bank.gatewayTrace).toHaveCount(0);
});
