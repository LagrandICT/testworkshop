import { expect, test } from '@playwright/test';
import { products } from '../src/server/catalogue.ts';
import { expectNoSidewaysScroll } from './helpers.ts';
import { DetailPage } from './pages/detail-page.ts';
import { HomePage } from './pages/home-page.ts';

test('the catalogue shows the hero and a few labelled products @smoke', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expect(home.heroText).toBeVisible();
  await expect(home.heroArt).toBeVisible();
  await expect(home.label('Jas Bries')).toHaveText('Nieuw');
  await expect(home.label('Trui Heide')).toHaveText('Populair');
});

for (const p of products) {
  test(`${p.id} shows Kenmerken, specs and reviews at 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const detail = await new DetailPage(page).goto(p.id, p.name);
    await expect(detail.image).toBeVisible();
    await expect(detail.features).toHaveCount(p.features.length);
    await expect(detail.features.first()).toContainText(p.features[0]);
    await expect(detail.specs).toContainText(p.specs.material);
    await expect(detail.specs).toContainText(p.specs.weight);
    await expect(detail.specs.getByText('Valt normaal')).toHaveCount(p.sizes ? 1 : 0);
    await expect(detail.reviews).toHaveCount(p.reviews.length);
    await expect(detail.reviews).toContainText(p.reviews.map((r) => `${r.rating} van 5 sterren`));
    await expectNoSidewaysScroll(page, p.id);
  });
}

test('every product page shows its own illustration', async ({ page }) => {
  // Each page waits for two API calls at 150 to 400 ms, so all of them take most of the default 30 s.
  test.slow();
  const detail = new DetailPage(page);
  const drawings = new Set<string>();
  for (const p of products) {
    await detail.goto(p.id, p.name);
    await expect(detail.image).toBeVisible();
    drawings.add((await detail.image.innerHTML()).replace(/#[0-9a-f]{6}/gi, '#'));
  }
  expect(drawings.size).toBe(products.length);
});
