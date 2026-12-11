import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/home-page.ts';

test('page 2 of Nieuw loses the label and lists products without it', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await home.sortBy('Naam A-Z');
  await home.labelFilter('Nieuw').click();
  await expect(home.labelFilter('Nieuw')).toHaveAttribute('aria-pressed', 'true');
  await home.goToPage(2);
  await expect(home.labelFilter('Nieuw')).toHaveAttribute('aria-pressed', 'false');
  await expect(home.sorting).toHaveValue('naam');
  await expect(page).toHaveURL(/sortering=naam/);
  await expect(page).not.toHaveURL(/label=/);
  await expect(home.cards).not.toHaveCount(0);
  const withoutLabel = home.cards.filter({ hasNot: page.getByTestId('card-label').filter({ hasText: /^Nieuw$/ }) });
  await expect(withoutLabel).not.toHaveCount(0);
});
