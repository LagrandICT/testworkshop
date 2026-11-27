import { expect, test } from '@playwright/test';
import { BasketPage } from './pages/basket-page.ts';
import { Footer } from './pages/footer.ts';
import { HomePage } from './pages/home-page.ts';
import { changeState, failNext } from './state.ts';

const friendly = 'Er ging iets mis. Probeer het later opnieuw.';

test('shows a notice when the catalogue cannot load', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expect(home.product('Jas Fjord')).toBeVisible();
  await failNext(page, 'producten');
  await home.category('Jassen').click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
  await expect(page.getByText('Laden...')).toHaveCount(0);
});

test('restores the Betalen button after a failed pay call', async ({ page }) => {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  const review = await basket.checkoutWith();
  await failNext(page, 'bestelling');
  await review.payButton.click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
  await expect(review.payButton).toBeEnabled();
  await review.pay();
});

test('restores In winkelmandje after a failed add', async ({ page }) => {
  const detail = await (await new HomePage(page).goto()).open('Jas Fjord');
  await detail.size('M').check();
  await failNext(page, 'mandje/regels');
  await detail.addButton.click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
  await expect(detail.addButton).toBeEnabled();
  await expect(detail.busy).toHaveCount(0);
  await detail.addButton.click();
  await expect(detail.viewBasketLink).toBeVisible();
});

test('shows a notice when starting over fails', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expect(home.product('Jas Fjord')).toBeVisible();
  await failNext(page, 'reset');
  page.once('dialog', (dialog) => void dialog.accept());
  await new Footer(page).startOverLink.click();
  await expect(page.getByRole('alert')).toHaveText(friendly);
});

test('says a basket line is gone when it was removed elsewhere', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }, { productId: 'mok-kampvuur', quantity: 1 }]);
  await expect(basket.removeButtons).toHaveCount(2);
  await changeState(page, (state) => ({ ...state, cart: { ...state.cart, lines: state.cart.lines.filter((l) => l.productId !== 'muts-ijs') } }));
  await basket.removeFor('Muts IJs').click();
  await expect(page.getByRole('alert')).toHaveText('Dit artikel staat niet meer in je winkelmandje');
  await expect(basket.removeButtons).toHaveCount(1);
});

test('moves focus to the first invalid field after a failed submit', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  const delivery = await basket.checkout();
  await delivery.continueButton.click();
  await expect(delivery.name).toBeFocused();
  await delivery.name.fill('Anna de Vries');
  await delivery.continueButton.click();
  await expect(delivery.street).toBeFocused();
});

test('shows Dit product bestaat niet for an unknown product', async ({ page }) => {
  await page.goto('/#/product/bestaat-niet');
  await expect(page.getByRole('alert')).toHaveText('Dit product bestaat niet');
});

test('says a basket line is gone when its quantity is edited after another tab removed it', async ({ page, context }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }, { productId: 'mok-kampvuur', quantity: 1 }]);
  const stale = await new BasketPage(await context.newPage()).goto();
  const quantity = stale.quantityFor('Muts IJs');
  await expect(quantity).toBeVisible();
  await basket.removeFor('Muts IJs').click();
  await expect(basket.removeButtons).toHaveCount(1);
  await quantity.fill('3');
  await quantity.press('Enter');
  await expect(stale.page.getByRole('alert')).toHaveText('Dit artikel staat niet meer in je winkelmandje');
  await expect(stale.removeButtons).toHaveCount(1);
});
