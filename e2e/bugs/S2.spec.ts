import { expect, test, type Locator, type Page } from '@playwright/test';
import type { CartLine } from '../../src/server/types.ts';
import { expectNoSidewaysScroll } from '../helpers.ts';
import { BasketPage } from '../pages/basket-page.ts';

const jas: CartLine[] = [{ productId: 'jas-fjord', size: 'M', quantity: 1 }];

async function checkoutBox(page: Page, width: number, height: number): Promise<Locator> {
  await page.setViewportSize({ width, height });
  const basket = await new BasketPage(page).seed(jas);
  await page.evaluate(() => window.scrollTo(document.documentElement.scrollWidth, document.documentElement.scrollHeight));
  return basket.checkoutLink;
}

test('Afrekenen lies outside a 360 x 640 viewport and the page does not scroll sideways', async ({ page }) => {
  const checkout = await checkoutBox(page, 360, 640);
  await expect(checkout).not.toBeInViewport({ ratio: 1 });
  await expect.poll(async () => { const box = await checkout.boundingBox(); return box ? box.x + box.width : 0; }).toBeGreaterThan(360);
  await expectNoSidewaysScroll(page);
});

test('Afrekenen is visible inside a 400 x 640 viewport', async ({ page }) => {
  await expect(await checkoutBox(page, 400, 640)).toBeInViewport({ ratio: 1 });
});

test('Afrekenen is visible inside a 1280 x 800 viewport', async ({ page }) => {
  await expect(await checkoutBox(page, 1280, 800)).toBeInViewport({ ratio: 1 });
});

test('Afrekenen follows the width when the window is resized on the basket page', async ({ page }) => {
  const checkout = await checkoutBox(page, 1280, 800);
  await page.setViewportSize({ width: 360, height: 640 });
  const right = async () => {
    const box = await checkout.boundingBox();
    return box!.x + box!.width;
  };
  await expect.poll(right).toBeGreaterThan(360);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(right).toBeLessThanOrEqual(1280);
});
