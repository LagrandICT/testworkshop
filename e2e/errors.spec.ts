import { expect, test, type Page } from '@playwright/test';
import { toReview } from './helpers.ts';

const failNext = (page: Page, part: string, count = 1) =>
  page.evaluate(([p, n]) => (window as unknown as { __failNext: (a: string, b: number) => void }).__failNext(p as string, n as number), [part, count]);

const friendly = 'Er ging iets mis. Probeer het zo nog eens.';

test('shows a notice when the catalogue cannot load', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  await failNext(page, 'producten');
  await page.getByRole('button', { name: 'Jassen' }).click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
  await expect(page.getByText('Laden...')).toHaveCount(0);
});

test('restores the Betalen button after a failed pay call', async ({ page }) => {
  await toReview(page);
  await failNext(page, 'bestelling');
  const pay = page.getByRole('button', { name: 'Betalen', exact: true });
  await pay.click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
  await expect(pay).toBeEnabled();
  await pay.click();
  await expect(page.getByRole('heading', { name: 'Oefenbank' })).toBeVisible();
});

test('restores In winkelmandje after a failed add', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Jas Fjord/ }).click();
  await page.getByRole('radio', { name: 'M', exact: true }).check();
  await failNext(page, 'mandje/regels');
  const add = page.getByRole('button', { name: 'In winkelmandje' });
  await add.click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
  await expect(add).not.toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByText('Even geduld...')).toHaveCount(0);
  await add.click();
  await expect(page.getByRole('link', { name: 'Bekijk winkelmandje' })).toBeVisible();
});
