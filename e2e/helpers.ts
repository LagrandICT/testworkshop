import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { initialStock } from '../src/server/catalogue.ts';
import type { CartLine } from '../src/server/types.ts';

export function buildId(): string {
  return (JSON.parse(readFileSync('out/build.json', 'utf8')) as { buildId: string }).buildId;
}

export async function seedBasket(page: Page, lines: CartLine[], code?: string): Promise<void> {
  const state = { version: 1, cart: { lines, code }, stock: initialStock(), orders: [], codeUsed: false };
  await page.goto('/');
  await page.evaluate((s) => localStorage.setItem('server:state', JSON.stringify(s)), state);
  await page.goto('/#/mandje');
  await page.reload();
}
