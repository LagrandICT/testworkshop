import { expect, test } from '@playwright/test';
import { toReview } from '../helpers.ts';

test('a resent order request with a lower unit price gives an order at that price', async ({ page }) => {
  await toReview(page);
  const posted = page.waitForRequest((r) => r.method() === 'POST' && r.url().includes('/api/bestelling'));
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  const request = await posted;
  await page.getByRole('heading', { name: 'Oefenbank' }).waitFor();
  expect(request.postData()).toContain('"unitPrice":12900');
  const body = (request.postData() ?? '').replace('"unitPrice":12900', '"unitPrice":1');
  expect(body).toContain('"unitPrice":1');
  const orderId = await page.evaluate(async ([url, text]) => {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: text });
    return ((await response.json()) as { orderId: string }).orderId;
  }, [request.url(), body]);
  expect(orderId).toMatch(/^KK-/);
  await page.goto(`/#/bank/${orderId}`);
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.goto('/#/bestellingen');
  await expect(page.getByTestId('order')).toContainText('€ 4,96');
});
