import { expect, test } from '@playwright/test';
import { jasFjordAtReview } from '../flows.ts';
import { OrdersPage } from '../pages/orders-page.ts';
import { PaymentPage } from '../pages/payment-page.ts';

test('a resent order request with a lower unit price gives an order at that price', async ({ page }) => {
  const review = await jasFjordAtReview(page);
  const posted = page.waitForRequest((r) => r.method() === 'POST' && r.url().includes('/api/bestelling'));
  await review.pay();
  const request = await posted;
  expect(request.postData()).toContain('"unitPrice":12900');
  const body = (request.postData() ?? '').replace('"unitPrice":12900', '"unitPrice":1');
  expect(body).toContain('"unitPrice":1');
  expect(body).not.toContain('"unitPrice":12900');
  const orderId = await page.evaluate(async ([url, text]) => {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: text });
    return ((await response.json()) as { orderId: string }).orderId;
  }, [request.url(), body]);
  expect(orderId).toMatch(/^KK-/);
  await (await new PaymentPage(page).goto(orderId)).succeed();
  const orders = await new OrdersPage(page).goto();
  await expect(orders.orders).toContainText('€ 4,96');
});
