import { expect, test } from '@playwright/test';
import { products } from '../src/server/catalogue.ts';

test('the catalogue shows the hero and a few labelled products @smoke', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Alle producten', level: 1 })).toBeVisible();
  await expect(page.getByText('Klaar voor het kampeerseizoen')).toBeVisible();
  await expect(page.locator('.hero svg[aria-hidden="true"]')).toBeVisible();
  for (const label of ['Nieuw', 'Populair']) await expect(page.locator('.card-label').filter({ hasText: label }).first()).toBeVisible();
});

test('every product page shows its own illustration, Kenmerken, specs and reviews at 320 px', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const drawings = new Set<string>();
  for (const p of products) {
    await page.goto(`/#/product/${p.id}`);
    await expect(page.getByRole('heading', { name: p.name, level: 1 })).toBeVisible();
    const art = page.locator('.product-image svg[aria-hidden="true"]');
    await expect(art).toBeVisible();
    drawings.add((await art.innerHTML()).replace(/#[0-9a-f]{6}/gi, '#'));
    const features = page.getByRole('region', { name: 'Kenmerken' }).getByRole('listitem');
    await expect(features).toHaveCount(p.features.length);
    const specs = page.getByRole('region', { name: 'Specificaties' });
    await expect(specs).toContainText(p.specs.material);
    await expect(specs).toContainText(p.specs.weight);
    await expect(specs.getByText('Valt normaal')).toHaveCount(p.sizes ? 1 : 0);
    const reviews = page.getByRole('region', { name: 'Reviews' }).getByRole('listitem');
    await expect(reviews).toHaveCount(p.reviews.length);
    await expect(reviews.first()).toContainText(`${p.reviews[0].rating} van 5 sterren`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), p.id).toBeLessThanOrEqual(0);
  }
  expect(drawings.size).toBe(products.length);
});
