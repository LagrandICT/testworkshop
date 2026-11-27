import { expect, test, type Page } from '@playwright/test';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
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

test('a first visit without a registration gets API answers', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/robots.txt');
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  await expectRealProducts(page, () => page.goto('/'));
});

test('loads data after a hard reload while a second tab is open', async ({ context, page: a }) => {
  const jas = (p: Page) => p.getByRole('link', { name: /Jas Fjord/ });
  const apiJson = (p: Page) => p.evaluate(async () => (await fetch('api/producten')).headers.get('content-type'));
  await a.goto('/');
  await expect(jas(a)).toBeVisible();
  const b = await context.newPage();
  await b.goto('/');
  await expect(jas(b)).toBeVisible();
  const cdp = await context.newCDPSession(b);
  const [response] = await Promise.all([productsResponse(b), cdp.send('Page.reload', { ignoreCache: true })]);
  expect(response.headers()['content-type']).toContain('application/json');
  await expect(jas(b)).toBeVisible({ timeout: 10_000 });
  expect(await apiJson(a)).toContain('application/json');
});

// Covers a rejected worker registration: no white page, no reload loop, the calls fail with the notice.
test('renders the shop without a loop when the worker cannot register', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.serviceWorker.register = () => Promise.reject(new Error('registration blocked'));
  });
  let navigations = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) navigations++; });
  await page.goto('/');
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Er ging iets mis. Probeer het later opnieuw.' })).toBeVisible();
  await page.waitForTimeout(2_000);
  expect(navigations).toBeLessThanOrEqual(2);
});

test.describe('served from a subfolder', () => {
  let server: Server;
  let port = 0;
  test.beforeAll(async () => {
    server = await serveSub(process.env.E2E_OUT_DIR ?? '.builds/e2e', 0);
    port = (server.address() as AddressInfo).port;
  });
  test.afterAll(() => new Promise<void>((done) => { server.close(() => done()); }));

  test('calls /webshop/api/ when served from /webshop/', async ({ page }) => {
    const request = page.waitForRequest((r) => r.url().includes('/api/producten'));
    await page.goto(`http://localhost:${port}/webshop/`);
    expect((await request).url()).toBe(`http://localhost:${port}/webshop/api/producten`);
    await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  });
});

test('answers a JSON 404 for an unknown api path and a wrong method', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Jas Fjord/ })).toBeVisible();
  const calls = await page.evaluate(async () => {
    const out = [];
    for (const [url, method] of [['api/onbekend', 'GET'], ['api/producten', 'POST']]) {
      const r = await fetch(url, { method, body: method === 'POST' ? '{}' : undefined });
      out.push({ status: r.status, type: r.headers.get('content-type'), body: await r.json() as unknown });
    }
    return out;
  });
  for (const c of calls) {
    expect(c.status).toBe(404);
    expect(c.type).toContain('application/json');
    expect(c.body).toEqual({ ok: false, message: expect.any(String) });
  }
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
