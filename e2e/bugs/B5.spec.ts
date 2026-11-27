import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/home-page.ts';
import { OrdersPage } from '../pages/orders-page.ts';

test('going back from the confirmation shows the bank again and paying twice makes two orders', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const bank = await (await basket.checkoutWith()).pay();
  await bank.succeed();
  await page.goBack();
  await expect(bank.heading).toBeVisible();
  await bank.succeed();
  const orders = await new OrdersPage(page).goto();
  await expect(orders.orders).toHaveCount(2);
  await expect(orders.orders.filter({ hasText: 'Betaald' })).toHaveCount(2);
});
