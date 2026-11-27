import type { Page } from '@playwright/test';
import { initialStock } from '../src/server/catalogue.ts';
import type { ServerState } from '../src/server/types.ts';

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
