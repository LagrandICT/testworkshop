import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { initialStock } from '../src/server/catalogue.ts';
import type { CartLine } from '../src/server/types.ts';

export function buildId(): string {
  return (JSON.parse(readFileSync(`.builds/build-${basename(process.env.E2E_OUT_DIR ?? '.builds/e2e')}.json`, 'utf8')) as { buildId: string }).buildId;
}

export async function seedBasket(page: Page, lines: CartLine[], code?: string): Promise<void> {
  const state = { version: 1, cart: { lines, code }, stock: initialStock(), orders: [], codeUsed: false };
  await page.goto('/');
  await page.evaluate((s) => localStorage.setItem('server:state', JSON.stringify(s)), state);
  await page.goto('/#/mandje');
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect(page.getByRole('heading', { name: 'Winkelmandje', level: 1 })).toBeVisible();
}

export async function expectNoSidewaysScroll(page: Page, where = ''): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: where }).toBeLessThanOrEqual(0);
}

export async function expectBasketCount(page: Page, count: number): Promise<void> {
  const name = `Winkelmandje ${count} ${count === 1 ? 'artikel' : 'artikelen'}`;
  await expect(page.getByRole('banner').getByRole('link', { name: /^Winkelmandje/ })).toHaveAccessibleName(name);
}

export async function addJasFjord(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('link', { name: /Jas Fjord/ }).click();
  await page.getByRole('radio', { name: 'M', exact: true }).check();
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await page.getByRole('link', { name: 'Bekijk winkelmandje' }).click();
}

export async function fillDelivery(page: Page): Promise<void> {
  await page.getByLabel('Naam').fill('Anna de Vries');
  await page.getByLabel('Straat en huisnummer').fill('Dorpsstraat 12');
  await page.getByLabel('Postcode').fill('1234 AB');
  await page.getByLabel('Plaats').fill('Utrecht');
  await page.getByLabel('E-mailadres').fill('anna@example.nl');
}

export async function toReview(page: Page): Promise<void> {
  await addJasFjord(page);
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await fillDelivery(page);
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await page.getByRole('heading', { name: 'Overzicht en betalen' }).waitFor();
}

export async function toBank(page: Page): Promise<void> {
  await toReview(page);
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  await page.getByRole('heading', { name: 'Oefenbank' }).waitFor();
}
