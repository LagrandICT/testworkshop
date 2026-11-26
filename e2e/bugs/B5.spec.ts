import { expect, test } from '@playwright/test';
import { toBank } from '../helpers.ts';

test('going back from the confirmation shows the bank again and paying twice makes two orders', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Oefenbank' })).toBeVisible();
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.goto('/#/bestellingen');
  const orders = page.getByTestId('order');
  await expect(orders).toHaveCount(2);
  await expect(orders.filter({ hasText: 'Betaald' })).toHaveCount(2);
});
