import { expect, test } from '@playwright/test';
import { toBank } from './helpers.ts';

test('payment @S1: a failed payment shows the friendly message and no technical text', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling mislukt' }).click();
  await expect(page.getByText('Je betaling is niet gelukt')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/Exception|at \w+ \(/);
  await expect(page.getByRole('link', { name: 'Terug naar winkelmandje' })).toBeVisible();
});

test('payment @S1: no reply fails after 20 seconds and keeps the basket', async ({ page }) => {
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

test('payment @D3: cancelling keeps the items and shows Geannuleerd in the history', async ({ page }) => {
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

test('payment @B5: back after the confirmation does not create a second order', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.goBack();
  await expect(page.getByText('Je winkelmandje is leeg')).toBeVisible();
  await page.goto('/#/bestellingen');
  await expect(page.getByTestId('order')).toHaveCount(1);
});

test('payment: a failed payment keeps the friendly message after a reload and offers no bank buttons', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling mislukt' }).click();
  await expect(page.getByRole('link', { name: 'Terug naar winkelmandje' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Je betaling is niet gelukt')).toBeVisible();
  await expect(page.getByRole('button', { name: /Betaling|Annuleren|Geen reactie/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Terug naar winkelmandje' })).toBeVisible();
});

test('payment @D3: a cancelled payment stays cancelled after a reload and offers no bank buttons', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Annuleren' }).click();
  await expect(page.getByText('Betaling geannuleerd')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Betaling geannuleerd')).toBeVisible();
  await expect(page.getByRole('button', { name: /Betaling|Annuleren|Geen reactie/ })).toHaveCount(0);
});

test('payment @B5: the bank page of a paid order shows the confirmation', async ({ page }) => {
  await toBank(page);
  const bank = page.url();
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.goto(bank);
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await expect(page).toHaveURL(/#\/bevestiging\/KK-\d{6}$/);
  await expect(page.getByRole('button', { name: 'Betaling gelukt' })).toHaveCount(0);
});

test('payment: no reply still waits at 19 seconds, fails at 20 and lists the order as failed', async ({ page }) => {
  await page.clock.install();
  await toBank(page);
  const orderId = (await page.getByRole('definition').first().textContent()) ?? '';
  expect(orderId).toMatch(/^KK-\d{6}$/);
  await page.getByRole('button', { name: 'Geen reactie' }).click();
  await page.clock.fastForward(19_000);
  await expect(page.getByText('We wachten op de bank')).toBeVisible();
  await expect(page.getByText('Je betaling is niet gelukt')).toHaveCount(0);
  await page.clock.fastForward(1_000);
  await expect(page.getByText('Je betaling is niet gelukt')).toBeVisible();
  await page.goto('/#/bestellingen');
  await expect(page.getByTestId('order').filter({ hasText: orderId })).toContainText('Betaling mislukt');
});
