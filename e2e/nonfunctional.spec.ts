import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { addJasFjord, fillDelivery, seedBasket } from './helpers.ts';

async function expectNoSeriousViolations(page: Page, where: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
}

async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let i = 0; i < 60; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('The element never received focus by Tab');
}

test('axe finds no serious or critical violations on any route', async ({ page }) => {
  const heading = (name: string | RegExp) => page.getByRole('heading', { name }).first();
  await page.goto('/');
  await expect(heading('Alle producten')).toBeVisible();
  await expectNoSeriousViolations(page, 'catalogue');
  await page.goto('/#/product/jas-fjord');
  await expect(heading('Jas Fjord')).toBeVisible();
  await expectNoSeriousViolations(page, 'product');
  await page.goto('/#/zoeken?q=tent');
  await expect(heading(/Zoekresultaten/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  await expectNoSeriousViolations(page, 'search');
  await addJasFjord(page);
  await expect(heading('Winkelmandje')).toBeVisible();
  await expectNoSeriousViolations(page, 'basket');
  await page.getByRole('link', { name: 'Afrekenen' }).click();
  await expect(heading('Bezorging')).toBeVisible();
  await expectNoSeriousViolations(page, 'bezorging');
  await fillDelivery(page);
  await page.getByRole('button', { name: 'Verder naar betalen' }).click();
  await expect(heading('Overzicht en betalen')).toBeVisible();
  await expectNoSeriousViolations(page, 'betalen');
  await page.getByRole('button', { name: 'Betalen', exact: true }).click();
  await expect(heading('Oefenbank')).toBeVisible();
  await expectNoSeriousViolations(page, 'bank');
  await page.getByRole('button', { name: 'Betaling gelukt' }).click();
  await expect(heading('Bedankt voor je bestelling')).toBeVisible();
  await expectNoSeriousViolations(page, 'bevestiging');
  await page.getByRole('link', { name: 'Mijn bestellingen' }).click();
  await expect(heading('Mijn bestellingen')).toBeVisible();
  await expectNoSeriousViolations(page, 'bestellingen');
});

test('nonfunctional @S2: Afrekenen stays reachable at 320 x 640', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedBasket(page, [{ productId: 'jas-fjord', size: 'M', quantity: 1 }]);
  const checkout = page.getByRole('link', { name: 'Afrekenen' });
  await expect(checkout).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const box = await checkout.boundingBox();
  expect(box).not.toBeNull();
  const { x, y, width, height } = box!;
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(320);
  expect(y).toBeGreaterThanOrEqual(0);
  expect(y + height).toBeLessThanOrEqual(640);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});

test('nonfunctional @M4: the route from basket to bank works by keyboard alone', async ({ page }) => {
  await seedBasket(page, [{ productId: 'jas-fjord', size: 'M', quantity: 1 }]);
  await tabTo(page, page.getByRole('link', { name: 'Afrekenen' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Bezorging' })).toBeVisible();
  const fields: [string, string][] = [
    ['Naam', 'Anna de Vries'],
    ['Straat en huisnummer', 'Dorpsstraat 12'],
    ['Postcode', '1234 AB'],
    ['Plaats', 'Utrecht'],
    ['E-mailadres', 'anna@example.nl'],
  ];
  for (const [label, value] of fields) {
    await tabTo(page, page.getByLabel(label));
    await page.keyboard.type(value);
  }
  await tabTo(page, page.getByRole('button', { name: 'Verder naar betalen' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Overzicht en betalen' })).toBeVisible();
  await tabTo(page, page.getByRole('button', { name: 'Betalen', exact: true }));
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'Oefenbank' })).toBeVisible();
});

test('nonfunctional @B6: search shows results within 300 ms', async ({ page }) => {
  await page.goto('/#/bestellingen');
  const box = page.getByRole('searchbox', { name: 'Zoeken' });
  await box.fill('tent');
  await page.evaluate(() => {
    const w = window as unknown as { searchTime: Promise<number> };
    w.searchTime = new Promise<number>((resolve) => {
      let start = 0;
      document.addEventListener('submit', () => { start = performance.now(); }, true);
      const observer = new MutationObserver(() => {
        const shown = Array.from(document.querySelectorAll('a')).some((a) => /Tent Horizon/.test(a.textContent ?? ''));
        if (start && shown) {
          observer.disconnect();
          resolve(performance.now() - start);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
  });
  await box.press('Enter');
  await expect(page.getByRole('link', { name: /Tent Horizon/ })).toBeVisible();
  const elapsed = await page.evaluate(() => (window as unknown as { searchTime: Promise<number> }).searchTime);
  expect(elapsed).toBeLessThan(300);
});
