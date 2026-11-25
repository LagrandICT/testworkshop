import { expect, test } from '@playwright/test';
import { toBank } from '../helpers.ts';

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
