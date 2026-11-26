import { expect, test } from '@playwright/test';
import { fillDelivery, toBank } from '../helpers.ts';

test('a failed payment shows a technical error block', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling mislukt' }).click();
  await expect(page.locator('pre')).toContainText(/Exception/);
  await expect(page.locator('pre')).toContainText(/at \w+ \(/);
  await expect(page.getByRole('link', { name: 'Terug naar winkelmandje' })).toBeVisible();
});

test('a payment time-out shows only the friendly message', async ({ page }) => {
  await page.clock.install();
  await toBank(page);
  await page.getByRole('button', { name: 'Geen reactie' }).click();
  await page.clock.fastForward(20_000);
  await expect(page.getByText('Je betaling is niet gelukt')).toBeVisible();
  await expect(page.locator('pre')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/Exception|at \w+ \(/);
});

test('after a reload a failed or cancelled payment shows no technical text and no bank buttons', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling mislukt' }).click();
  await expect(page.locator('pre')).toContainText(/Exception/);
  await page.reload();
  await expect(page.getByText('Je betaling is niet gelukt')).toBeVisible();
  await expect(page.locator('pre')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Betaling|Annuleren|Geen reactie/ })).toHaveCount(0);
  await page.goto('/#/mandje');
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await fillDelivery(page);
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  await page.getByRole('button', { name: 'Annuleren' }).click();
  await expect(page.getByText('Betaling geannuleerd')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /Oefenbank|Bedankt voor je bestelling/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Betaling|Annuleren|Geen reactie/ })).toHaveCount(0);
  await expect(page.locator('pre')).toHaveCount(0);
});
