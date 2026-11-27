import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, type Page } from '@playwright/test';
import type { CartLine } from '../src/server/types.ts';
import { BasketPage } from './pages/basket-page.ts';
import { DeliveryPage } from './pages/delivery-page.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import type { PaymentPage } from './pages/payment-page.ts';
import type { ReviewPage } from './pages/review-page.ts';

export { failNext, seedBrokenState, seedState } from './state.ts';

export function buildId(): string {
  return (JSON.parse(readFileSync(`.builds/build-${basename(process.env.E2E_OUT_DIR ?? '.builds/e2e')}.json`, 'utf8')) as { buildId: string }).buildId;
}

export async function expectNoSidewaysScroll(page: Page, where = ''): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: where }).toBeLessThanOrEqual(0);
}

// Wrappers below keep the specs that Task 4 migrates working; remove them then.
export async function seedBasket(page: Page, lines: CartLine[], code?: string): Promise<void> {
  await new BasketPage(page).seed(lines, code);
}

export async function expectBasketCount(page: Page, count: number): Promise<void> {
  await new Header(page).expectCount(count);
}

export async function addJasFjord(page: Page): Promise<BasketPage> {
  const detail = await (await new HomePage(page).goto()).open('Jas Fjord');
  await detail.add('M');
  return detail.viewBasket();
}

export async function fillDelivery(page: Page): Promise<void> {
  await new DeliveryPage(page).fill();
}

export async function toReview(page: Page): Promise<ReviewPage> {
  const delivery = await (await addJasFjord(page)).checkout();
  await delivery.fill();
  return delivery.continue();
}

export async function toBank(page: Page): Promise<PaymentPage> {
  return (await toReview(page)).pay();
}
