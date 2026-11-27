import { expect, test, type Page } from '@playwright/test';
import type { Server } from 'node:http';
import { serveSub } from '../scripts/serve-sub.ts';

const productsResponse = (page: Page) =>
  page.waitForResponse((r) => r.url().includes('/api/producten') && r.status() === 200);

async function expectRealProducts(page: Page, action: () => Promise<unknown>): Promise<void> {
  const [response] = await Promise.all([productsResponse(page), action()]);
  expect(response.headers()['content-type']).toContain('application/json');
  expect(await response.json()).toBeTruthy();
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible({ timeout: 10_000 });
}

test('shows API calls in the network traffic', async ({ page }) => {
  const request = page.waitForRequest((r) => r.url().includes('/api/producten'));
  await page.goto('/');
  expect((await request).url()).toContain('/api/producten');
});

test('loads the catalogue after a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  await expectRealProducts(page, () => page.reload());
});

test('loads the catalogue in a fresh browser context', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await expectRealProducts(page, () => page.goto('/'));
  await context.close();
});

test('does not reload in a loop when the worker cannot take control', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route('**/mockServiceWorker.js', (r) => r.abort());
  let navigations = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) navigations++; });
  await page.goto('/').catch(() => undefined);
  await page.waitForTimeout(5_000);
  expect(navigations).toBeLessThanOrEqual(2);
  console.log('navigations:', navigations, 'root children:', await page.locator('#root > *').count());
  await context.close();
});

test.describe('served from a subfolder', () => {
  let server: Server;
  const port = 4181;
  test.beforeAll(async () => { server = await serveSub(process.env.E2E_OUT_DIR ?? 'dist-e2e', port); });
  test.afterAll(() => new Promise<void>((done) => { server.close(() => done()); }));

  test('calls /webshop/api/ when served from /webshop/', async ({ page }) => {
    const request = page.waitForRequest((r) => r.url().includes('/api/producten'));
    await page.goto(`http://localhost:${port}/webshop/`);
    expect((await request).url()).toBe(`http://localhost:${port}/webshop/api/producten`);
    await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  });
});

test('answers a JSON 404 for an unknown api path', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  const result = await page.evaluate(async () => {
    const r = await fetch('api/onbekend');
    return { status: r.status, type: r.headers.get('content-type'), body: await r.json() as unknown };
  });
  expect(result.status).toBe(404);
  expect(result.type).toContain('application/json');
  expect(result.body).toBeTruthy();
});

test('keeps the console free of MSW messages', async ({ page }) => {
  const messages: string[] = [];
  page.on('console', (m) => messages.push(m.text()));
  await page.goto('/');
  await page.getByRole('link', { name: /Jas Fjord/ }).click();
  await page.getByRole('radio', { name: 'M', exact: true }).check();
  await page.getByRole('button', { name: 'In winkelmandje' }).click();
  await expect(page.getByText('Toegevoegd')).toBeVisible();
  expect(messages.filter((m) => m.includes('[MSW]'))).toEqual([]);
});
