import { expect, test } from '@playwright/test';
import { formatEuro } from '../src/money.ts';
import { expectNoSidewaysScroll } from './helpers.ts';
import { BasketPage } from './pages/basket-page.ts';
import { Footer } from './pages/footer.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import { PaymentPage } from './pages/payment-page.ts';
import { ReviewPage } from './pages/review-page.ts';
import { changeState } from './state.ts';

test('the whole route from catalogue to a delivered order @smoke', async ({ page }) => {
  await page.clock.install();
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  await basket.applyCode('WELKOM10');
  const delivery = await basket.checkout();
  await expect(delivery.deliveryDate).not.toHaveValue('');
  await delivery.fill();
  const bank = await (await delivery.continue()).pay();
  const confirmation = await bank.succeed();
  const orderId = (await confirmation.orderId.textContent()) ?? '';
  expect(orderId).toMatch(/^KK-\d{6}$/);
  const header = new Header(page);
  await header.expectCount(0);
  const row = (await header.viewOrders()).order(orderId);
  await expect(row).toContainText('Betaald');
  await page.clock.fastForward(6 * 60 * 1000);
  await expect(row).toContainText('Bezorgd');
});

test('refreshing the basket page keeps the page', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  await expect(page).toHaveURL(/#\/mandje$/);
  await page.reload();
  await expect(page).toHaveURL(/#\/mandje$/);
  await expect(basket.heading).toBeVisible();
});

test('delivery shows field errors beside the fields', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const delivery = await basket.checkout();
  await delivery.continueButton.click();
  await expect(delivery.name).toHaveAccessibleDescription('Vul dit veld in');
  await delivery.fill();
  await delivery.postcode.fill('12');
  await delivery.continueButton.click();
  await expect(delivery.postcode).toHaveAccessibleDescription(/geldige postcode/);
});

test('empty basket and unknown orders show friendly pages', async ({ page }) => {
  const basket = new BasketPage(page);
  for (const route of ['/#/bezorging', '/#/betalen']) {
    await page.goto(route);
    await expect(basket.empty).toBeVisible();
    await expect(page.getByRole('link', { name: 'Verder winkelen' })).toBeVisible();
  }
  for (const route of ['/#/bank/KK-000000', '/#/bevestiging/KK-000000']) {
    await page.goto(route);
    await expect(page.getByText('Deze bestelling bestaat niet')).toBeVisible();
  }
});

test('an expired payment shows a friendly message', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const bank = await (await basket.checkoutWith()).pay();
  await changeState(page, (state) => ({ ...state, orders: [] }));
  await bank.successButton.click();
  await expect(page.getByText('Deze betaling is verlopen')).toBeVisible();
  await expect(bank.backToBasketLink).toBeVisible();
});

test('the new pages do not scroll sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const delivery = await basket.checkout();
  await delivery.fill();
  await expectNoSidewaysScroll(page);
  const review = await delivery.continue();
  await expectNoSidewaysScroll(page);
  const bank = await review.pay();
  await expectNoSidewaysScroll(page);
  await bank.succeed();
  await expectNoSidewaysScroll(page);
});

test('a double click on Betalen gives one order', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const review = await basket.checkoutWith();
  await review.payButton.dblclick();
  await new PaymentPage(page).succeed();
  const orders = await new Header(page).viewOrders();
  await expect(orders.orders).toHaveCount(1);
});

test('a changed basket gives the same amount on review, bank, confirmation and history', async ({ page }) => {
  const header = new Header(page);
  const added = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const firstReview = await added.checkoutWith();
  await expect(firstReview.summary('total')).toContainText(formatEuro(12900));
  const basket = await header.viewBasket();
  const input = basket.quantityFor('Jas Fjord');
  await input.fill('3');
  await input.blur();
  await header.expectCount(3);
  await basket.applyCode('WELKOM10');
  const total = formatEuro(34830);
  await expect(basket.summary('total')).toContainText(total);
  const review = await new ReviewPage(page).goto();
  await expect(review.summary('total')).toContainText(total);
  const bank = await review.pay();
  await expect(bank.amount).toHaveText(total);
  const confirmation = await bank.succeed();
  await expect(confirmation.summary('total')).toContainText(total);
  const orders = await confirmation.viewOrders();
  await expect(orders.orders).toContainText(total);
});

test('the bank amount stays the order amount when the basket changes', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const bank = await (await basket.checkoutWith()).pay();
  const amount = await bank.amount.textContent();
  const url = page.url();
  const input = (await basket.goto()).quantityFor('Jas Fjord');
  await input.fill('4');
  await input.blur();
  await new Header(page).expectCount(4);
  await page.goto(url);
  await expect(bank.amount).toHaveText(amount ?? '');
});

test('starting the shop over clears the orders and the basket', async ({ page }) => {
  const header = new Header(page);
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  await (await (await basket.checkoutWith()).pay()).succeed();
  const orders = await header.viewOrders();
  await expect(orders.orders).toHaveCount(1);
  await new Footer(page).startOver();
  await orders.goto();
  await expect(orders.noOrders).toBeVisible();
  await expect(orders.orders).toHaveCount(0);
  await header.expectCount(0);
});

test('starting the shop over also forgets the delivery details', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  await basket.checkoutWith();
  const home = await new Footer(page).startOver();
  const delivery = await (await (await home.goto()).addToBasket('Jas Fjord', 'M')).checkout();
  await expect(delivery.name).toHaveValue('');
  await expect(delivery.postcode).toHaveValue('');
});

test('basket and review never show a product id while the catalogue loads', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { sawId: boolean };
    w.sawId = false;
    new MutationObserver(() => {
      if (/jas-fjord/.test(document.body?.innerText ?? '')) w.sawId = true;
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  await basket.checkoutWith();
  await expect(page.getByText(/1 x Jas Fjord/)).toBeVisible();
  await new Header(page).viewBasket();
  await expect(basket.product('Jas Fjord')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { sawId: boolean }).sawId)).toBe(false);
});
