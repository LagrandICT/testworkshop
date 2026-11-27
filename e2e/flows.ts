import type { Page } from '@playwright/test';
import { HomePage } from './pages/home-page.ts';
import type { PaymentPage } from './pages/payment-page.ts';
import type { ReviewPage } from './pages/review-page.ts';

export async function jasFjordAtReview(page: Page): Promise<ReviewPage> {
  const basket = await (await new HomePage(page).goto()).addToBasket('Jas Fjord', 'M');
  return basket.checkoutWith();
}

export async function jasFjordAtBank(page: Page): Promise<PaymentPage> {
  return (await jasFjordAtReview(page)).pay();
}
