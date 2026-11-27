import { expect, test, type Page } from '@playwright/test';
import { seedBasket, toReview } from './helpers.ts';

const failNext = (page: Page, part: string, count = 1) =>
  page.evaluate(([p, n]) => (window as unknown as { __failNext: (a: string, b: number) => void }).__failNext(p as string, n as number), [part, count]);

const friendly = 'Er ging iets mis. Probeer het later opnieuw.';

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

test('shows a notice when starting over fails', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  await failNext(page, 'reset');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('link', { name: 'Shop opnieuw beginnen' }).click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
});

test('says a basket line is gone when it was removed elsewhere', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }, { productId: 'mok-kampvuur', quantity: 1 }]);
  await expect(page.getByRole('button', { name: /Verwijder/ })).toHaveCount(2);
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('server:state') as string) as { cart: { lines: { productId: string }[] } };
    state.cart.lines = state.cart.lines.filter((l) => l.productId !== 'muts-ijs');
    localStorage.setItem('server:state', JSON.stringify(state));
  });
  await page.getByRole('button', { name: /Verwijder.*muts/i }).click();
  await expect(page.getByRole('alert')).toHaveText('Dit artikel staat niet meer in je winkelmandje');
  await expect(page.getByRole('button', { name: /Verwijder/ })).toHaveCount(1);
});

test('moves focus to the first invalid field after a failed submit', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(page.getByLabel('Naam')).toBeFocused();
  await page.getByLabel('Naam').fill('Anna de Vries');
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(page.getByLabel('Straat en huisnummer')).toBeFocused();
});

test('shows Dit product bestaat niet for an unknown product', async ({ page }) => {
  await page.goto('/#/product/bestaat-niet');
  await expect(page.getByRole('alert')).toHaveText('Dit product bestaat niet');
});

test('says a basket line is gone when its quantity is edited after another tab removed it', async ({ page, context }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }, { productId: 'mok-kampvuur', quantity: 1 }]);
  const stale = await context.newPage();
  await stale.goto('/#/mandje');
  const quantity = stale.getByRole('textbox', { name: /Aantal.*muts/i });
  await expect(quantity).toBeVisible();
  await page.getByRole('button', { name: /Verwijder.*muts/i }).click();
  await expect(page.getByRole('button', { name: /Verwijder/ })).toHaveCount(1);
  await quantity.fill('3');
  await quantity.press('Enter');
  await expect(stale.getByRole('alert')).toHaveText('Dit artikel staat niet meer in je winkelmandje');
  await expect(stale.getByRole('button', { name: /Verwijder/ })).toHaveCount(1);
});
