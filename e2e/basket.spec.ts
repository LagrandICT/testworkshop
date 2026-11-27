import { expect, test } from '@playwright/test';
import { formatEuro } from '../src/money.ts';
import type { CartLine } from '../src/server/types.ts';
import { expectBasketCount, fillDelivery, seedBasket } from './helpers.ts';
import { products } from '../src/server/catalogue.ts';
import { copy } from '../src/copy.ts';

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
    await seedBasket(page, lines, code);
    await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(expected.subtotal));
    if (expected.discount) await expect(page.getByTestId('summary-discount')).toContainText(formatEuro(-expected.discount));
    else await expect(page.getByTestId('summary-discount')).toHaveCount(0);
    if (expected.shipping) await expect(page.getByTestId('summary-shipping')).toContainText(formatEuro(expected.shipping));
    else await expect(page.getByTestId('summary-shipping')).toContainText('Gratis');
    await expect(page.getByTestId('summary-total')).toContainText(formatEuro(expected.total));
    await expect(page.getByTestId('summary-vat')).toContainText(formatEuro(expected.vat));
    await page.getByRole('link', { name: 'Afrekenen' }).click();
    await fillDelivery(page);
    await page.getByRole('button', { name: 'Verder naar betalen' }).click();
    await expect(page.getByRole('heading', { name: 'Overzicht en betalen' })).toBeVisible();
    await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(expected.subtotal));
    if (expected.discount) await expect(page.getByTestId('summary-discount')).toContainText(formatEuro(expected.discount));
    else await expect(page.getByTestId('summary-discount')).toHaveCount(0);
    if (expected.shipping) await expect(page.getByTestId('summary-shipping')).toContainText(formatEuro(expected.shipping));
    else await expect(page.getByTestId('summary-shipping')).toContainText('Gratis');
    await expect(page.getByTestId('summary-total')).toContainText(formatEuro(expected.total));
    await expect(page.getByTestId('summary-vat')).toContainText(formatEuro(expected.vat));
    await page.getByRole('button', { name: 'Betalen', exact: true }).click();
    await expect(page.getByTestId('bank-amount')).toHaveText(formatEuro(expected.total));
  });
}

test('@D1 four units cost all four', async ({ page }) => {
  await seedBasket(page, [
    { productId: 'mok-kampvuur', quantity: 1 },
    { productId: 'sokken-pad', quantity: 1 },
    { productId: 'shirt-duin', size: 'S', quantity: 1 },
    { productId: 'muts-ijs', quantity: 1 },
  ]);
  await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(6739));
  await expect(page.getByTestId('summary-total')).toContainText(formatEuro(6739));
  await expect(page.getByTestId('summary-vat')).toContainText(formatEuro(1170));
  await expect(page.getByTestId('line-total')).toHaveText([995, 1250, 2495, 1999].map(formatEuro));
});

test('an invalid quantity shows the message and no NaN', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 2 }]);
  const input = page.getByRole('textbox', { name: /Aantal/ });
  await input.fill('abc');
  await input.press('Enter');
  await expect(page.getByText('Kies een heel aantal vanaf 1')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('NaN');
  await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(3998));
});

test('a valid quantity updates the totals on blur @smoke', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  const input = page.getByRole('textbox', { name: /Aantal/ });
  await input.fill('3');
  await input.blur();
  await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(5997));
  await expectBasketCount(page, 3);
});

test('quick quantity changes end on the last value with consistent totals @D1', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  const input = page.getByRole('textbox', { name: /Aantal/ });
  for (const value of ['2', '7', '4', '9', '5']) {
    await input.fill(value);
    await input.press('Enter');
  }
  await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(5 * 1999));
  await expect(page.getByTestId('line-total')).toHaveText(formatEuro(5 * 1999));
  await expectBasketCount(page, 5);
  await expect(input).toHaveValue('5');
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(5 * 1999));
  await expectBasketCount(page, 5);
});

test('typing a quantity and then removing the line ends with an empty basket', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  await page.getByRole('textbox', { name: /Aantal/ }).fill('4');
  await page.getByRole('button', { name: /Verwijder/ }).click();
  await expect(page.getByText('Je winkelmandje is leeg')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByText('Je winkelmandje is leeg')).toBeVisible();
  await expectBasketCount(page, 0);
});

test('removing the last line shows the empty basket without checkout', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  await expect(page.getByRole('link', { name: 'Afrekenen' })).toHaveAttribute('href', '#/bezorging');
  await page.getByRole('button', { name: /Verwijder/ }).click();
  await expect(page.getByText('Je winkelmandje is leeg')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Afrekenen' })).toHaveCount(0);
  await expect(page.getByTestId('summary-total')).toHaveCount(0);
});

test('starting the shop over clears the basket', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  await expectBasketCount(page, 1);
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('link', { name: 'Shop opnieuw beginnen' }).click();
  await expect(page.getByRole('heading', { name: 'Alle producten' })).toBeVisible();
  await expectBasketCount(page, 0);
  await page.goto('/#/mandje');
  await expect(page.getByText('Je winkelmandje is leeg')).toBeVisible();
});

test('a discount code can be refused and applied', async ({ page }) => {
  await seedBasket(page, [{ productId: 'trui-heide', size: 'L', quantity: 1 }]);
  await page.getByRole('textbox', { name: 'Kortingscode' }).fill('NOPE');
  await page.getByRole('button', { name: 'Toepassen' }).click();
  await expect(page.getByText('Deze kortingscode is niet geldig')).toBeVisible();
  await page.getByRole('textbox', { name: 'Kortingscode' }).fill('welkom10');
  await page.getByRole('button', { name: 'Toepassen' }).click();
  await expect(page.getByTestId('summary-discount')).toContainText(formatEuro(-600));
});

for (const product of products) {
  test(`@M1${product.id === 'trui-heide' ? ' @R1' : ''} ${product.id} can be added in every size`, async ({ page }) => {
    await page.goto(`/#/product/${product.id}`);
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
    let added = 0;
    for (const size of product.sizes ?? [undefined]) {
      if (size) await page.getByRole('radio', { name: size, exact: true }).check();
      await page.getByRole('button', { name: copy.addToBasket }).click();
      added += 1;
      await expect(page.locator('.badge'), `${product.id} ${size ?? ''}`).toHaveText(String(added));
    }
  });
}

test('@M2 @D1 a quantity of 99 is accepted and 100 is refused', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  const input = page.getByRole('textbox', { name: /Aantal/ });
  await input.fill('99');
  await input.press('Enter');
  await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(99 * 1999));
  await expectBasketCount(page, 99);
  await expect(page.getByText(copy.quantityMax)).toHaveCount(0);
  await expect(input).toHaveValue('99');
  await input.fill('100');
  await input.press('Enter');
  await expect(page.getByText(copy.quantityMax)).toBeVisible();
  await expect(page.getByTestId('summary-subtotal')).toContainText(formatEuro(99 * 1999));
  await expect(input).toHaveValue('99');
  await input.blur();
  await expect(page.getByText(copy.quantityMax)).toBeVisible();
});

test('a refused quantity returns the field to the valid amount and keeps the message', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 2 }]);
  const input = page.getByRole('textbox', { name: /Aantal/ });
  await input.fill('abc');
  await input.press('Enter');
  await expect(page.getByText(copy.quantityInvalid)).toBeVisible();
  await expect(input).toHaveValue('2');
  await input.blur();
  await expect(page.getByText(copy.quantityInvalid)).toBeVisible();
  await expect(input).toHaveValue('2');
  await expect(page.getByTestId('line-total')).toHaveText(formatEuro(2 * 1999));
});

test('a refused discount code message disappears when the code field changes', async ({ page }) => {
  await seedBasket(page, [{ productId: 'trui-heide', size: 'L', quantity: 1 }]);
  const field = page.getByRole('textbox', { name: 'Kortingscode' });
  await field.fill('NOPE');
  await page.getByRole('button', { name: 'Toepassen' }).click();
  await expect(page.getByText('Deze kortingscode is niet geldig')).toBeVisible();
  await field.fill('WELKOM');
  await expect(page.getByText('Deze kortingscode is niet geldig')).toHaveCount(0);
});

test('adding, applying a code and changing a quantity show a busy state while the shop answers', async ({ page }) => {
  await page.goto('/#/product/muts-ijs');
  const add = page.getByRole('button', { name: 'In winkelmandje' });
  await add.dblclick();
  await expect(add).toBeDisabled();
  await expect(page.getByText('Even geduld...')).toBeVisible();
  await expect(page.getByText('Toegevoegd')).toBeVisible();
  await expect(add).toBeEnabled();
  await expect(page.getByText('Even geduld...')).toHaveCount(0);
  await page.waitForTimeout(1000);
  await expect(page.locator('.badge')).toHaveText('1');
  await page.getByRole('link', { name: 'Bekijk winkelmandje' }).click();
  await page.getByRole('textbox', { name: 'Kortingscode' }).fill('WELKOM10');
  const apply = page.getByRole('button', { name: 'Toepassen' });
  await apply.click();
  await expect(apply).toBeDisabled();
  await expect(page.getByText('Even geduld...')).toBeVisible();
  await expect(page.getByTestId('summary-discount')).toBeVisible();
  await expect(apply).toBeEnabled();
  const input = page.getByRole('textbox', { name: /Aantal/ });
  await input.fill('3');
  await input.press('Enter');
  await expect(page.getByText('Even geduld...')).toBeVisible();
  await expect(input).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.badge')).toHaveText('3');
  await expect(page.getByText('Even geduld...')).toHaveCount(0);
});
