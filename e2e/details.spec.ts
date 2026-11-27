import { expect, test } from '@playwright/test';
import { products } from '../src/server/catalogue.ts';
import { expectNoSidewaysScroll } from './helpers.ts';
import { DetailPage } from './pages/detail-page.ts';
import { HomePage } from './pages/home-page.ts';

test('the catalogue shows the hero and a few labelled products @smoke', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expect(home.heroTitle).toBeVisible();
  await expect(page.locator('.hero svg[aria-hidden="true"]')).toBeVisible();
  for (const label of ['Nieuw', 'Populair']) await expect(page.locator('.card-label').filter({ hasText: label }).first()).toBeVisible();
});

test('every product page shows its own illustration, Kenmerken, specs and reviews at 320 px', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const detail = new DetailPage(page);
  const drawings = new Set<string>();
  for (const p of products) {
    await detail.goto(p.id, p.name);
    const art = page.locator('.product-image svg[aria-hidden="true"]');
    await expect(art).toBeVisible();
    drawings.add((await art.innerHTML()).replace(/#[0-9a-f]{6}/gi, '#'));
    await expect(detail.features).toHaveCount(p.features.length);
    await expect(detail.specs).toContainText(p.specs.material);
    await expect(detail.specs).toContainText(p.specs.weight);
    await expect(detail.specs.getByText('Valt normaal')).toHaveCount(p.sizes ? 1 : 0);
    await expect(detail.reviews).toHaveCount(p.reviews.length);
    await expect(detail.reviews.first()).toContainText(`${p.reviews[0].rating} van 5 sterren`);
    await expectNoSidewaysScroll(page, p.id);
  }
  expect(drawings.size).toBe(products.length);
});
