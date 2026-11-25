import { expect, test } from '@playwright/test';
import { buildId } from './helpers.ts';

const categories = ['Jassen', 'Truien en shirts', 'Kamperen', 'Accessoires'];

test('the catalogue shows every category and filters by one', async ({ page }) => {
  await page.goto('/');
  const filter = page.getByRole('navigation', { name: 'Categorieën' });
  for (const name of categories) await expect(filter.getByRole('button', { name })).toBeVisible();
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  await filter.getByRole('button', { name: 'Kamperen' }).click();
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toHaveCount(0);
});

test('a product page shows sizes and adds size M', async ({ page }) => {
  await page.goto('/#/product/jas-fjord');
  await expect(page.getByRole('heading', { name: 'Jas Fjord' })).toBeVisible();
  for (const size of ['S', 'M', 'L', 'XL', 'XXL']) await expect(page.getByRole('radio', { name: size, exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'M', exact: true }).check();
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await expect(page.getByText('Toegevoegd')).toBeVisible();
  await expect(page.getByRole('link', { name: /Winkelmandje.*1/ })).toBeVisible();
});

test('adding without a size asks for one', async ({ page }) => {
  await page.goto('/#/product/jas-fjord');
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await expect(page.getByText('Kies eerst een maat')).toBeVisible();
});

test('search finds a product by name', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Zoeken' }).fill('TENT');
  await page.getByRole('button', { name: 'Zoek' }).click();
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toHaveCount(0);
});

test('the footer shows the build id', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(`Versie ${buildId()}`)).toBeVisible();
});

test('junk server state shows the recovery notice', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('server:state', '{kapot'));
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'hersteld' })).toBeVisible();
});

test('the page does not scroll sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const route of ['/', '/#/product/jas-fjord', '/#/mandje']) {
    await page.goto(route);
    await expect(page.getByRole('contentinfo')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});
