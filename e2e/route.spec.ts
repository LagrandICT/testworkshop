import { expect, test } from '@playwright/test';
import { addJasFjord, fillDelivery, toBank, toReview } from './helpers.ts';
import { copy } from '../src/copy.ts';

test('the whole route from catalogue to a delivered order @smoke', async ({ page }) => {
  await page.clock.install();
  await addJasFjord(page);
  await page.getByRole('textbox', { name: 'Kortingscode' }).fill('WELKOM10');
  await page.getByRole('button', { name: 'Toepassen' }).click();
  await expect(page.getByTestId('summary-discount')).toBeVisible();
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await expect(page.getByLabel('Bezorgdatum')).not.toHaveValue('');
  await fillDelivery(page);
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(page.getByRole('heading', { name: 'Overzicht en betalen' })).toBeVisible();
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Oefenbank' })).toBeVisible();
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  const orderId = (await page.getByTestId('order-id').textContent()) ?? '';
  expect(orderId).toMatch(/^KK-\d{6}$/);
  await expect(page.getByRole('link', { name: /Winkelmandje.*0/ })).toBeVisible();
  await page.getByRole('link', { name: 'Mijn bestellingen' }).click();
  const row = page.getByTestId('order').filter({ hasText: orderId });
  await expect(row).toContainText('Betaald');
  await page.clock.fastForward(6 * 60 * 1000);
  await expect(row).toContainText('Bezorgd');
});

test('refreshing the basket page keeps the page', async ({ page }) => {
  await addJasFjord(page);
  await expect(page).toHaveURL(/#\/mandje$/);
  await page.reload();
  await expect(page).toHaveURL(/#\/mandje$/);
  await expect(page.getByRole('heading', { name: 'Winkelmandje' })).toBeVisible();
});

test('delivery shows field errors beside the fields', async ({ page }) => {
  await addJasFjord(page);
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(page.getByLabel('Naam')).toHaveAccessibleDescription('Vul dit veld in');
  await fillDelivery(page);
  await page.getByLabel('Postcode').fill('12');
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(page.getByLabel('Postcode')).toHaveAccessibleDescription(/geldige postcode/);
});

test('empty basket and unknown orders show friendly pages', async ({ page }) => {
  for (const route of ['/#/bezorging', '/#/betalen']) {
    await page.goto(route);
    await expect(page.getByText('Je winkelmandje is leeg')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Verder winkelen' })).toBeVisible();
  }
  for (const route of ['/#/bank/KK-000000', '/#/bevestiging/KK-000000']) {
    await page.goto(route);
    await expect(page.getByText('Deze bestelling bestaat niet')).toBeVisible();
  }
});

test('an expired payment shows a friendly message', async ({ page }) => {
  await toBank(page);
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('server:state') ?? '{}') as { orders: unknown[] };
    state.orders = [];
    localStorage.setItem('server:state', JSON.stringify(state));
  });
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByText('Deze betaling is verlopen')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Terug naar winkelmandje' })).toBeVisible();
});

test('the new pages do not scroll sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const sideways = (): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await addJasFjord(page);
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await fillDelivery(page);
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(page.getByRole('heading', { name: 'Overzicht en betalen' })).toBeVisible();
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Oefenbank' })).toBeVisible();
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  expect(await sideways()).toBeLessThanOrEqual(0);
});

test('a double click on Betalen gives one order', async ({ page }) => {
  await toReview(page);
  await page.getByRole('button', { name: 'Betalen', exact: true }).dblclick();
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.getByRole('link', { name: 'Mijn bestellingen' }).click();
  await expect(page.getByTestId('order')).toHaveCount(1);
});

test('a changed basket gives the same amount on review, bank, confirmation and history', async ({ page }) => {
  await toReview(page);
  const before = (await page.getByTestId('summary-total').textContent()) ?? '';
  await page.getByRole('banner').getByRole('link', { name: /Winkelmandje/ }).click();
  const input = page.getByRole('textbox', { name: /Aantal/ });
  await input.fill('3');
  await input.blur();
  await expect(page.getByRole('link', { name: /Winkelmandje.*3/ })).toBeVisible();
  await page.getByRole('textbox', { name: 'Kortingscode' }).fill('WELKOM10');
  await page.getByRole('button', { name: 'Toepassen' }).click();
  await expect(page.getByTestId('summary-discount')).toBeVisible();
  const expected = (await page.getByTestId('summary-total').textContent()) ?? '';
  expect(expected).not.toBe(before);
  await page.goto('/#/betalen');
  await expect(page.getByTestId('summary-total')).toHaveText(expected);
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  const amount = page.getByTestId('bank-amount');
  await expect(amount).toBeVisible();
  const figure = (text: string | null): string => (text ?? '').replace(/^Totaal/, '');
  await expect(page.getByTestId('bank-amount')).toHaveText(figure(expected));
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByTestId('summary-total')).toHaveText(expected);
  await page.getByRole('link', { name: 'Bekijk al je bestellingen' }).click();
  await expect(page.getByTestId('order')).toContainText(figure(expected));
});

test('the bank amount stays the order amount when the basket changes', async ({ page }) => {
  await toBank(page);
  const amount = await page.getByTestId('bank-amount').textContent();
  const url = page.url();
  await page.goto('/#/mandje');
  const input = page.getByRole('textbox', { name: /Aantal/ });
  await input.fill('4');
  await input.blur();
  await expect(page.getByRole('link', { name: /Winkelmandje.*4/ })).toBeVisible();
  await page.goto(url);
  await expect(page.getByTestId('bank-amount')).toHaveText(amount ?? '');
});

test('starting the shop over clears the orders and the basket', async ({ page }) => {
  await toBank(page);
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(page.getByRole('heading', { name: 'Bedankt voor je bestelling' })).toBeVisible();
  await page.getByRole('link', { name: 'Mijn bestellingen' }).click();
  await expect(page.getByTestId('order')).toHaveCount(1);
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('link', { name: 'Shop opnieuw beginnen' }).click();
  await expect(page.getByRole('heading', { name: 'Alle producten' })).toBeVisible();
  await page.goto('/#/bestellingen');
  await expect(page.getByText(copy.noOrders)).toBeVisible();
  await expect(page.getByTestId('order')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Winkelmandje.*0/ })).toBeVisible();
});

test('starting the shop over also forgets the delivery details', async ({ page }) => {
  await toReview(page);
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('link', { name: 'Shop opnieuw beginnen' }).click();
  await expect(page.getByRole('heading', { name: 'Alle producten' })).toBeVisible();
  await addJasFjord(page);
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await expect(page.getByRole('heading', { name: 'Bezorging' })).toBeVisible();
  await expect(page.getByLabel('Naam')).toHaveValue('');
  await expect(page.getByLabel('Postcode')).toHaveValue('');
});

test('basket and review never show a product id while the catalogue loads', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { sawId: boolean };
    w.sawId = false;
    new MutationObserver(() => {
      if (/jas-fjord/.test(document.body?.innerText ?? '')) w.sawId = true;
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  await addJasFjord(page);
  await expect(page.getByRole('heading', { name: 'Winkelmandje' })).toBeVisible();
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await fillDelivery(page);
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(page.getByText(/1 x Jas Fjord/)).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: /Winkelmandje/ }).click();
  await expect(page.getByRole('link', { name: 'Jas Fjord' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { sawId: boolean }).sawId)).toBe(false);
});
