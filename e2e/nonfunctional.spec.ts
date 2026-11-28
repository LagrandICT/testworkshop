import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectNoSidewaysScroll } from './helpers.ts';
import { BasketPage } from './pages/basket-page.ts';
import { DeliveryPage } from './pages/delivery-page.ts';
import { DetailPage } from './pages/detail-page.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import { OrdersPage } from './pages/orders-page.ts';
import { PaymentPage } from './pages/payment-page.ts';
import { ReviewPage } from './pages/review-page.ts';
import { SearchPage } from './pages/search-page.ts';

async function expectNoSeriousViolations(page: Page, where: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
}

async function tabTo(page: Page, target: Locator): Promise<void> {
  await expect(async () => {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused({ timeout: 50 });
  }).toPass({ timeout: 15_000, intervals: [0] });
}

test('axe finds no serious or critical violations on any route', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expectNoSeriousViolations(page, 'catalogue');
  await new DetailPage(page).goto('jas-fjord', 'Jas Fjord');
  await expectNoSeriousViolations(page, 'product');
  const search = await new SearchPage(page).goto('tent');
  await expect(search.product('Tent Horizon')).toBeVisible();
  await expectNoSeriousViolations(page, 'search');
  const basket = await (await home.goto()).addToBasket('Jas Fjord', 'M');
  await expectNoSeriousViolations(page, 'basket');
  const delivery = await basket.checkout();
  await expectNoSeriousViolations(page, 'bezorging');
  await delivery.fill();
  const review = await delivery.continue();
  await expectNoSeriousViolations(page, 'betalen');
  const bank = await review.pay();
  await expectNoSeriousViolations(page, 'bank');
  await bank.succeed();
  await expectNoSeriousViolations(page, 'bevestiging');
  await new Header(page).viewOrders();
  await expectNoSeriousViolations(page, 'bestellingen');
});

test('nonfunctional @S2: Afrekenen stays reachable at 320 x 640', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const basket = await new BasketPage(page).seed([{ productId: 'jas-fjord', size: 'M', quantity: 1 }]);
  await expect(basket.checkoutLink).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(basket.checkoutLink).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScroll(page);
});

test('nonfunctional @M4: the route from basket to bank works by keyboard alone', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'jas-fjord', size: 'M', quantity: 1 }]);
  await tabTo(page, basket.checkoutLink);
  await page.keyboard.press('Enter');
  const delivery = new DeliveryPage(page);
  await expect(delivery.heading).toBeVisible();
  const fields: [Locator, string][] = [
    [delivery.name, 'Anna de Vries'],
    [delivery.street, 'Dorpsstraat 12'],
    [delivery.postcode, '1234 AB'],
    [delivery.city, 'Utrecht'],
    [delivery.email, 'anna@example.nl'],
  ];
  for (const [field, value] of fields) {
    await tabTo(page, field);
    await page.keyboard.type(value);
  }
  await tabTo(page, delivery.continueButton);
  await page.keyboard.press('Enter');
  const review = new ReviewPage(page);
  await expect(review.heading).toBeVisible();
  await tabTo(page, review.payButton);
  await page.keyboard.press('Space');
  await expect(new PaymentPage(page).heading).toBeVisible();
});

test('nonfunctional @B6: search shows results within 1500 ms', async ({ page }) => {
  await new OrdersPage(page).goto();
  const box = new Header(page).searchBox;
  await box.fill('tent');
  await page.evaluate(() => {
    const w = window as unknown as { searchTime: Promise<number> };
    w.searchTime = new Promise<number>((resolve) => {
      let start = 0;
      document.addEventListener('submit', () => { start = performance.now(); }, true);
      const observer = new MutationObserver(() => {
        const shown = Array.from(document.querySelectorAll('a')).some((a) => /Tent Horizon/.test(a.textContent ?? ''));
        if (start && shown) {
          observer.disconnect();
          resolve(performance.now() - start);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
  });
  await box.press('Enter');
  await expect(new SearchPage(page).product('Tent Horizon')).toBeVisible();
  const elapsed = await page.evaluate(() => (window as unknown as { searchTime: Promise<number> }).searchTime);
  expect(elapsed).toBeLessThan(1500);
});
