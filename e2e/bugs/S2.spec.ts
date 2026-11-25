import { expect, test, type Page } from '@playwright/test';
import { seedBasket } from '../helpers.ts';

const jas = [{ productId: 'jas-fjord', size: 'M', quantity: 1 }];

async function checkoutBox(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await seedBasket(page, jas);
  const checkout = page.getByRole('link', { name: 'Afrekenen' });
  await page.evaluate(() => window.scrollTo(document.documentElement.scrollWidth, document.documentElement.scrollHeight));
  const box = await checkout.boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

test('Afrekenen lies outside a 360 x 640 viewport and cannot be scrolled into view', async ({ page }) => {
  const box = await checkoutBox(page, 360, 640);
  expect(box.x + box.width > 360 || box.x >= 360).toBe(true);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});

test('Afrekenen is visible inside a 400 x 640 viewport', async ({ page }) => {
  const box = await checkoutBox(page, 400, 640);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(400);
});

test('Afrekenen is visible inside a 1280 x 800 viewport', async ({ page }) => {
  const box = await checkoutBox(page, 1280, 800);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
  expect(box.y + box.height).toBeLessThanOrEqual(800);
});

test('Afrekenen follows the width when the window is resized on the basket page', async ({ page }) => {
  await checkoutBox(page, 1280, 800);
  await page.setViewportSize({ width: 360, height: 640 });
  const right = async () => {
    const box = await page.getByRole('link', { name: 'Afrekenen' }).boundingBox();
    return box!.x + box!.width;
  };
  await expect.poll(right).toBeGreaterThan(360);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(right).toBeLessThanOrEqual(1280);
});
