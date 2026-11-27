import { expect, test, type Page } from '@playwright/test';
import { BasketPage } from './pages/basket-page.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import { OrdersPage } from './pages/orders-page.ts';
import type { PaymentPage } from './pages/payment-page.ts';

async function jasFjordAtBank(page: Page): Promise<PaymentPage> {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  return (await basket.checkoutWith()).pay();
}

test('payment @S1: a failed payment shows the friendly message and no technical text', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.fail();
  await expect(bank.failedMessage).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/Exception|at \w+ \(/);
  await expect(bank.backToBasketLink).toBeVisible();
});

test('payment @S1: no reply fails after 20 seconds and keeps the basket', async ({ page }) => {
  await page.clock.install();
  const bank = await jasFjordAtBank(page);
  await bank.noReply();
  await page.clock.fastForward(20_000);
  await expect(bank.failedMessage).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/Exception|at \w+ \(/);
  await bank.backToBasketLink.click();
  await expect(new BasketPage(page).product('Jas Fjord')).toBeVisible();
});

test('payment @D3: cancelling keeps the items and shows Geannuleerd in the history', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.cancel();
  const orders = await new OrdersPage(page).goto();
  await page.reload();
  await expect(orders.orders).toContainText('Geannuleerd');
  const basket = await new BasketPage(page).goto();
  await expect(basket.product('Jas Fjord')).toBeVisible();
  await new Header(page).expectCount(1);
});

test('payment @B5: back after the confirmation does not create a second order', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.succeed();
  await page.goBack();
  await expect(new BasketPage(page).empty).toBeVisible();
  const orders = await new OrdersPage(page).goto();
  await expect(orders.orders).toHaveCount(1);
});

test('payment: a failed payment keeps the friendly message after a reload and offers no bank buttons', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.fail();
  await page.reload();
  await expect(bank.failedMessage).toBeVisible();
  await bank.expectNoBankButtons();
  await expect(bank.backToBasketLink).toBeVisible();
});

test('payment @D3: a cancelled payment stays cancelled after a reload and offers no bank buttons', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.cancel();
  await page.reload();
  await expect(bank.cancelledMessage).toBeVisible();
  await bank.expectNoBankButtons();
});

test('payment @B5: the bank page of a paid order shows the confirmation', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  const url = page.url();
  const confirmation = await bank.succeed();
  await page.goto(url);
  await expect(confirmation.heading).toBeVisible();
  await expect(page).toHaveURL(/#\/bevestiging\/KK-\d{6}$/);
  await expect(bank.successButton).toHaveCount(0);
});

test('payment: no reply still waits at 19 seconds, fails at 20 and lists the order as failed', async ({ page }) => {
  await page.clock.install();
  const bank = await jasFjordAtBank(page);
  await expect(page).toHaveURL(/#\/bank\/KK-\d{6}$/);
  const orderId = page.url().slice(-9);
  await bank.noReply();
  await page.clock.fastForward(19_000);
  await expect(bank.waitingMessage).toBeVisible();
  await expect(bank.failedMessage).toHaveCount(0);
  await page.clock.fastForward(1_000);
  await expect(bank.failedMessage).toBeVisible();
  const orders = await new OrdersPage(page).goto();
  await expect(orders.order(orderId)).toContainText('Betaling mislukt');
});
