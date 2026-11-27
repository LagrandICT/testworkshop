import { expect, test } from '@playwright/test';
import { jasFjordAtBank } from '../flows.ts';
import { OrdersPage } from '../pages/orders-page.ts';

test('going back from the confirmation shows the bank again and paying twice makes two orders', async ({ page }) => {
  const bank = await jasFjordAtBank(page);
  await bank.succeed();
  await page.goBack();
  await expect(bank.heading).toBeVisible();
  await bank.succeed();
  const orders = await new OrdersPage(page).goto();
  await expect(orders.orders).toHaveCount(2);
  await expect(orders.orders.filter({ hasText: 'Betaald' })).toHaveCount(2);
});
