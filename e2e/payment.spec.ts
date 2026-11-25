import { expect, test } from '@playwright/test';
import { toBank } from './helpers.ts';

test('payment @S1 @D3 @B5: a failed payment shows the friendly message and no technical text', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling mislukt' }).click();
  await expect(page.getByText('Je betaling is niet gelukt')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/Exception|at \w+ \(/);
  await expect(page.getByRole('link', { name: 'Terug naar winkelmandje' })).toBeVisible();
});

test('payment @S1 @D3 @B5: no reply fails after 20 seconds and keeps the basket', async ({ page }) => {
  await page.clock.install();
  await toBank(page);
  await page.getByRole('button', { name: 'Geen reactie' }).click();
  await expect(page.getByText('We wachten op de bank')).toBeVisible();
  await page.clock.fastForward(20_000);
  await expect(page.getByText('Je betaling is niet gelukt')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/Exception|at \w+ \(/);
  await page.getByRole('link', { name: 'Terug naar winkelmandje' }).click();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
});

test('payment @S1 @D3 @B5: cancelling keeps the items and shows Geannuleerd in the history', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Annuleren' }).click();
  await expect(page.getByText('Betaling geannuleerd')).toBeVisible();
  await page.goto('/#/bestellingen');
  await page.reload();
  await expect(page.getByTestId('order')).toContainText('Geannuleerd');
  await page.goto('/#/mandje');
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Winkelmandje.*1/ })).toBeVisible();
});

test('payment @S1 @D3 @B5: back after the confirmation does not create a second order', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.goBack();
  await expect(page.getByText('Je winkelmandje is leeg')).toBeVisible();
  await page.goto('/#/bestellingen');
  await expect(page.getByTestId('order')).toHaveCount(1);
});
