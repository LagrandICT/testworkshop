import { expect, test, type Page } from '@playwright/test';
import { formatEuro } from '../src/money.ts';
import type { CartLine } from '../src/server/types.ts';
import { products } from '../src/server/catalogue.ts';
import { BasketPage } from './pages/basket-page.ts';
import { DetailPage } from './pages/detail-page.ts';
import { Header } from './pages/header.ts';

interface Expected { subtotal: number; discount?: number; shipping: number; total: number; vat: number }

const baskets: { name: string; lines: CartLine[]; code?: string; expected: Expected }[] = [
  { name: '1x shirt-duin', lines: [{ productId: 'shirt-duin', size: 'M', quantity: 1 }], expected: { subtotal: 2495, shipping: 495, total: 2990, vat: 519 } },
  { name: '3x muts-ijs gets free shipping', lines: [{ productId: 'muts-ijs', quantity: 3 }], expected: { subtotal: 5997, shipping: 0, total: 5997, vat: 1041 } },
  { name: 'WELKOM10 on trui-heide', lines: [{ productId: 'trui-heide', size: 'L', quantity: 1 }], code: 'WELKOM10', expected: { subtotal: 5995, discount: 600, shipping: 0, total: 5395, vat: 936 } },
  { name: '@M3 shipping is judged after discount', lines: [{ productId: 'muts-ijs', quantity: 1 }, { productId: 'lamp-lichtpunt', quantity: 1 }], code: 'WELKOM10', expected: { subtotal: 5498, discount: 550, shipping: 495, total: 5443, vat: 945 } },
  { name: '@B3 vat is rounded once over the total', lines: [{ productId: 'mok-kampvuur', quantity: 1 }, { productId: 'slaapzak-noorderlicht', quantity: 1 }], expected: { subtotal: 9895, shipping: 0, total: 9895, vat: 1717 } },
];

for (const { name, lines, code, expected } of baskets) {
  test(`basket totals: ${name}`, async ({ page }) => {
    const basket = await new BasketPage(page).seed(lines, code);
    await expect(basket.summary('subtotal')).toContainText(formatEuro(expected.subtotal));
    if (expected.discount) await expect(basket.summary('discount')).toContainText(formatEuro(-expected.discount));
    else await expect(basket.summary('discount')).toHaveCount(0);
    if (expected.shipping) await expect(basket.summary('shipping')).toContainText(formatEuro(expected.shipping));
    else await expect(basket.summary('shipping')).toContainText('Gratis');
    await expect(basket.summary('total')).toContainText(formatEuro(expected.total));
    await expect(basket.summary('vat')).toContainText(formatEuro(expected.vat));
    const delivery = await basket.checkout();
    await delivery.fill();
    const review = await delivery.continue();
    await expect(review.summary('subtotal')).toContainText(formatEuro(expected.subtotal));
    if (expected.discount) await expect(review.summary('discount')).toContainText(formatEuro(-expected.discount));
    else await expect(review.summary('discount')).toHaveCount(0);
    if (expected.shipping) await expect(review.summary('shipping')).toContainText(formatEuro(expected.shipping));
    else await expect(review.summary('shipping')).toContainText('Gratis');
    await expect(review.summary('total')).toContainText(formatEuro(expected.total));
    await expect(review.summary('vat')).toContainText(formatEuro(expected.vat));
    const bank = await review.pay();
    await expect(bank.amount).toHaveText(formatEuro(expected.total));
  });
}

test('@D1 four units cost all four', async ({ page }) => {
  const basket = await new BasketPage(page).seed([
    { productId: 'mok-kampvuur', quantity: 1 },
    { productId: 'sokken-pad', quantity: 1 },
    { productId: 'shirt-duin', size: 'S', quantity: 1 },
    { productId: 'muts-ijs', quantity: 1 },
  ]);
  await expect(basket.summary('subtotal')).toContainText(formatEuro(6739));
  await expect(basket.summary('total')).toContainText(formatEuro(6739));
  await expect(basket.summary('vat')).toContainText(formatEuro(1170));
  await expect(basket.lineTotals).toHaveText([995, 1250, 2495, 1999].map(formatEuro));
});

test('a valid quantity updates the totals on blur @smoke', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  const input = basket.quantityFor('Muts IJs');
  await input.fill('3');
  await input.blur();
  await expect(basket.summary('subtotal')).toContainText(formatEuro(5997));
  await new Header(page).expectCount(3);
});

test('quick quantity changes end on the last value with consistent totals @D1', async ({ page }) => {
  await page.clock.install();
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  const header = new Header(page);
  const input = basket.quantityFor('Muts IJs');
  for (const value of ['2', '7', '4', '9', '5']) {
    await input.fill(value);
    await input.press('Enter');
  }
  await expect(basket.summary('subtotal')).toContainText(formatEuro(5 * 1999));
  await expect(basket.lineTotals).toHaveText(formatEuro(5 * 1999));
  await header.expectCount(5);
  await expect(input).toHaveValue('5');
  await page.clock.runFor(1500);
  await expect(input).not.toHaveAttribute('aria-busy', 'true');
  await expect(basket.summary('subtotal')).toContainText(formatEuro(5 * 1999));
  await header.expectCount(5);
});

test('typing a quantity and then removing the line ends with an empty basket', async ({ page }) => {
  await page.clock.install();
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  const answers: string[] = [];
  page.on('response', (r) => { if (r.url().includes('/api/mandje')) answers.push(r.request().method()); });
  const lateAnswer = page.waitForResponse((r) => r.request().method() === 'PUT' && r.url().includes('/api/mandje/regels/'));
  await basket.quantityFor('Muts IJs').fill('4');
  await basket.removeFor('Muts IJs').click();
  await expect(basket.empty).toBeVisible();
  await page.clock.runFor(1500);
  await lateAnswer;
  // The app reloads the cart after the quantity answer; that reload is what would show a resurrected line.
  await expect.poll(() => answers.slice(answers.lastIndexOf('PUT') + 1).includes('GET')).toBe(true);
  await expect(basket.empty).toBeVisible();
  await new Header(page).expectCount(0);
});

test('removing the last line shows the empty basket without checkout', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  await expect(basket.checkoutLink).toHaveAttribute('href', '#/bezorging');
  await basket.removeFor('Muts IJs').click();
  await expect(basket.empty).toBeVisible();
  await expect(basket.checkoutLink).toHaveCount(0);
  await expect(basket.summary('total')).toHaveCount(0);
});

test('a discount code can be refused and applied', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'trui-heide', size: 'L', quantity: 1 }]);
  await basket.codeField.fill('NOPE');
  await basket.applyButton.click();
  await expect(basket.codeRefused).toBeVisible();
  await basket.applyCode('welkom10');
  await expect(basket.summary('discount')).toContainText(formatEuro(-600));
});

for (const product of products) {
  test(`@M1${product.id === 'trui-heide' ? ' @R1' : ''} ${product.id} can be added in every size`, async ({ page }) => {
    const detail = await new DetailPage(page).goto(product.id, product.name);
    let added = 0;
    for (const size of product.sizes ?? [undefined]) {
      if (size) await detail.size(size).check();
      await detail.addButton.click();
      added += 1;
      await expect(new Header(page).badge, `${product.id} ${size ?? ''}`).toHaveText(String(added));
    }
  });
}

test('@M2 @D1 a quantity of 99 is accepted and 100 is refused', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  const input = basket.quantityFor('Muts IJs');
  await input.fill('99');
  await input.press('Enter');
  await expect(basket.summary('subtotal')).toContainText(formatEuro(99 * 1999));
  await new Header(page).expectCount(99);
  await expect(page.getByText('Je kunt maximaal 99 stuks bestellen')).toHaveCount(0);
  await expect(input).toHaveValue('99');
  await input.fill('100');
  await input.press('Enter');
  await expect(page.getByText('Je kunt maximaal 99 stuks bestellen')).toBeVisible();
  await expect(basket.summary('subtotal')).toContainText(formatEuro(99 * 1999));
  await expect(input).toHaveValue('99');
  await input.blur();
  await expect(page.getByText('Je kunt maximaal 99 stuks bestellen')).toBeVisible();
});

test('an invalid quantity shows the message and no NaN, and returns the field to the valid amount', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 2 }]);
  const input = basket.quantityFor('Muts IJs');
  await input.fill('abc');
  await input.press('Enter');
  await expect(page.getByText('Kies een heel aantal vanaf 1')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('NaN');
  await expect(input).toHaveValue('2');
  await input.blur();
  await expect(page.getByText('Kies een heel aantal vanaf 1')).toBeVisible();
  await expect(input).toHaveValue('2');
  await expect(basket.summary('subtotal')).toContainText(formatEuro(3998));
  await expect(basket.lineTotals).toHaveText(formatEuro(2 * 1999));
});

test('a refused discount code message disappears when the code field changes', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'trui-heide', size: 'L', quantity: 1 }]);
  await basket.codeField.fill('NOPE');
  await basket.applyButton.click();
  await expect(basket.codeRefused).toBeVisible();
  await basket.codeField.fill('WELKOM');
  await expect(basket.codeRefused).toHaveCount(0);
});

const clockStart = new Date('2026-03-02T10:00:00');

async function holdTime(page: Page): Promise<void> {
  await page.clock.pauseAt(new Date(clockStart.getTime() + 60_000));
}

test('adding shows a busy state and a double click adds once', async ({ page }) => {
  await page.clock.install({ time: clockStart });
  const detail = await new DetailPage(page).goto('muts-ijs', 'Muts IJs');
  const adds: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/mandje/regels')) adds.push(r.url()); });
  await holdTime(page);
  await detail.addButton.dblclick();
  await expect(detail.addButton).toBeDisabled();
  await expect(detail.busy).toBeVisible();
  await page.clock.resume();
  await expect(detail.added).toBeVisible();
  await expect(detail.addButton).toBeEnabled();
  await expect(detail.busy).toHaveCount(0);
  await expect(new Header(page).badge).toHaveText('1');
  expect(adds).toHaveLength(1);
});

test('applying a code shows a busy state while the shop answers', async ({ page }) => {
  await page.clock.install({ time: clockStart });
  const basket = await new BasketPage(page).seed([{ productId: 'trui-heide', size: 'L', quantity: 1 }]);
  await basket.codeField.fill('WELKOM10');
  await holdTime(page);
  await basket.applyButton.click();
  await expect(basket.applyButton).toBeDisabled();
  await expect(basket.busy).toBeVisible();
  await page.clock.resume();
  await expect(basket.summary('discount')).toBeVisible();
  await expect(basket.applyButton).toBeEnabled();
  await expect(basket.busy).toHaveCount(0);
});

test('changing a quantity shows a busy state on the field while the shop answers', async ({ page }) => {
  await page.clock.install({ time: clockStart });
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  const input = basket.quantityFor('Muts IJs');
  await holdTime(page);
  await input.fill('3');
  await input.press('Enter');
  await expect(basket.busy).toBeVisible();
  await expect(input).toHaveAttribute('aria-busy', 'true');
  await page.clock.resume();
  await expect(new Header(page).badge).toHaveText('3');
  await expect(input).not.toHaveAttribute('aria-busy', 'true');
  await expect(basket.busy).toHaveCount(0);
});
