import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { initialStock } from '../src/server/catalogue.ts';
import type { CartLine, ServerState } from '../src/server/types.ts';
import { BasketPage } from './pages/basket-page.ts';
import { DeliveryPage } from './pages/delivery-page.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import type { PaymentPage } from './pages/payment-page.ts';
import type { ReviewPage } from './pages/review-page.ts';

export function buildId(): string {
  return (JSON.parse(readFileSync(`.builds/build-${basename(process.env.E2E_OUT_DIR ?? '.builds/e2e')}.json`, 'utf8')) as { buildId: string }).buildId;
}

async function writeState(page: Page, text: string): Promise<void> {
  await page.goto('/');
  await page.evaluate((t) => localStorage.setItem('server:state', t), text);
}

export async function seedState(page: Page, overrides: Partial<ServerState> = {}): Promise<void> {
  const state: ServerState = { version: 1, cart: { lines: [] }, stock: initialStock(), orders: [], codeUsed: false, ...overrides };
  await writeState(page, JSON.stringify(state));
}

export async function seedBrokenState(page: Page, text: string): Promise<void> {
  await writeState(page, text);
}

export async function failNext(page: Page, part: string, count: number): Promise<void> {
  await page.evaluate(([p, n]) => (window as unknown as { __failNext: (a: string, b: number) => void }).__failNext(p as string, n as number), [part, count]);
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
