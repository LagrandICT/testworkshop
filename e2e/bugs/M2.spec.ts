import { expect, test } from '@playwright/test';
import { formatEuro } from '../../src/money.ts';
import { seedBasket } from '../helpers.ts';

test('a quantity of 99 or 100 becomes 67 in the field, the line total and the badge without a message', async ({ page }) => {
  await seedBasket(page, [{ productId: 'muts-ijs', quantity: 1 }]);
  const input = page.getByRole('textbox', { name: /Aantal/ });
  for (const typed of ['99', '100']) {
    await input.fill(typed);
    await input.press('Enter');
    await expect(page.getByTestId('line-total')).toHaveText(formatEuro(67 * 1999));
    await expect(input).toHaveValue('67');
    await expect(page.locator('.badge')).toHaveText('67');
    await expect(page.getByText('Je kunt maximaal 99 stuks bestellen')).toHaveCount(0);
  }
});
