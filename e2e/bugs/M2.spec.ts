import { expect, test } from '@playwright/test';
import { formatEuro } from '../../src/money.ts';
import { BasketPage } from '../pages/basket-page.ts';
import { Header } from '../pages/header.ts';

test('a quantity of 99 or 100 becomes 67 in the field, the line total and the badge without a message', async ({ page }) => {
  const basket = await new BasketPage(page).seed([{ productId: 'muts-ijs', quantity: 1 }]);
  const input = basket.quantityFor('Muts IJs');
  for (const typed of ['99', '100']) {
    await input.fill(typed);
    await input.press('Enter');
    await expect(basket.lineTotals).toHaveText(formatEuro(67 * 1999));
    await expect(input).toHaveValue('67');
    await expect(new Header(page).badge).toHaveText('67');
    await expect(page.getByText('Je kunt maximaal 99 stuks bestellen')).toHaveCount(0);
  }
});
