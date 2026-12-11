import { expect, test } from '@playwright/test';
import { eggWord } from '../src/server/browse.ts';
import { products } from '../src/server/catalogue.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import type { Label, Product } from '../src/server/types.ts';

const names = (list: Product[]): string[] => list.map((p) => p.name);
const byPrice = (up: boolean): Product[] => [...products].sort((a, b) => (up ? a.price - b.price : b.price - a.price));
const withLabel = (label: Label): Product[] => products.filter((p) => p.labels.includes(label));
const apiFailed = 'Er ging iets mis. Probeer het later opnieuw.';

test('pages Alle into four pages with twelve, twelve, twelve and four cards @P1', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expect(home.count).toHaveText('40 producten');
  await expect(home.pageOf).toHaveText('Pagina 1 van 4');
  await expect(home.cards).toContainText(names(products.slice(0, 12)));
  for (const [n, from, to] of [[2, 12, 24], [3, 24, 36], [4, 36, 40]] as const) {
    await home.goToPage(n);
    await expect(home.pageOf).toHaveText(`Pagina ${n} van 4`);
    await expect(home.cards).toHaveCount(to - from);
    await expect(home.cards).toContainText(names(products.slice(from, to)));
  }
});

test('sorts by price ascending and descending @P2', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await home.sortBy('Prijs oplopend');
  await expect(home.cards).toContainText(names(byPrice(true).slice(0, 12)));
  await home.sortBy('Prijs aflopend');
  await expect(home.cards).toContainText(names(byPrice(false).slice(0, 12)));
});

test('filters on Nieuw and combines it with a category @P4', async ({ page }) => {
  const home = await new HomePage(page).goto();
  const nieuw = withLabel('nieuw');
  await home.labelFilter('Nieuw').click();
  await expect(home.labelFilter('Nieuw')).toHaveAttribute('aria-pressed', 'true');
  await expect(home.count).toHaveText(`${nieuw.length} producten`);
  await expect(home.pageOf).toHaveText('Pagina 1 van 2');
  await expect(home.cards).toHaveCount(12);
  await home.filterBy('Jassen');
  const jassen = nieuw.filter((p) => p.category === 'Jassen');
  await expect(home.count).toHaveText(`${jassen.length} producten`);
  await expect(home.cards).toHaveCount(jassen.length);
  await expect(home.cards).toContainText(names(jassen));
  await home.labelFilter('Nieuw').click();
  await expect(home.labelFilter('Nieuw')).toHaveAttribute('aria-pressed', 'false');
  await expect(home.count).toHaveText(`${products.filter((p) => p.category === 'Jassen').length} producten`);
});

test('keeps the label on page 2 @P1 @P3', async ({ page }) => {
  const home = await new HomePage(page).goto();
  const populair = withLabel('populair').sort((a, b) => a.name.localeCompare(b.name, 'nl'));
  await home.sortBy('Naam A-Z');
  await home.labelFilter('Populair').click();
  await home.goToPage(2);
  await expect(home.labelFilter('Populair')).toHaveAttribute('aria-pressed', 'true');
  await expect(home.sorting).toHaveValue('naam');
  await expect(home.cards).toHaveCount(populair.length - 12);
  await expect(home.cards).toContainText(names(populair.slice(12)));
});

test('a new filter or sort goes back to page 1', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await home.goToPage(2);
  await home.filterBy('Kamperen');
  await expect(home.pageOf).toHaveText('Pagina 1 van 1');
  await expect(page).not.toHaveURL(/pagina/);
  await home.filterBy('Alle');
  await home.goToPage(2);
  await home.sortBy('Naam A-Z');
  await expect(home.pageOf).toHaveText('Pagina 1 van 4');
  await expect(page).not.toHaveURL(/pagina/);
  await home.goToPage(2);
  await home.labelFilter('Nieuw').click();
  await expect(home.pageOf).toHaveText('Pagina 1 van 2');
  await expect(page).not.toHaveURL(/pagina/);
});

for (const value of ['abc', '0', '5']) {
  test(`pagina=${value} shows Deze pagina bestaat niet without the failure notice`, async ({ page }) => {
    const home = new HomePage(page);
    await page.goto(`/#/?pagina=${value}`);
    await expect(home.missing).toBeVisible();
    await expect(page.getByText(apiFailed)).toHaveCount(0);
    await expect(home.cards).toHaveCount(0);
    await page.getByRole('link', { name: 'Naar pagina 1' }).click();
    await expect(home.pageOf).toHaveText('Pagina 1 van 4');
    await expect(home.cards).toHaveCount(12);
  });
}

test('unknown sortering and label fall back to the full list', async ({ page }) => {
  const home = new HomePage(page);
  await page.goto('/#/?sortering=zomaar&label=blauw');
  await expect(home.count).toHaveText('40 producten');
  await expect(home.cards).toContainText(names(products.slice(0, 12)));
  await expect(home.sorting).toHaveValue('standaard');
  for (const name of ['Nieuw', 'Populair']) await expect(home.labelFilter(name)).toHaveAttribute('aria-pressed', 'false');
});

test('pagina=99 shows the easter egg with the codeword', async ({ page }) => {
  await page.goto('/#/?pagina=99');
  const heading = page.getByRole('heading', { name: 'I got 99 problems, but a bug ain\'t one.', level: 1 });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveAttribute('lang', 'en');
  await expect(page.getByText('Jij bent verder gekomen dan de kaart reikt.')).toBeVisible();
  await expect(page.getByText(`Codewoord: ${eggWord()}`)).toBeVisible();
  await expect(page.getByTestId('egg-art')).toBeAttached();
  await expect(page.getByText(apiFailed)).toHaveCount(0);
});

test('search shows labels and all hits on one page, also for the term e', async ({ page }) => {
  await new HomePage(page).goto();
  const results = await new Header(page).search('e');
  await expect(results.cardLabels.first()).toBeVisible();
  await expect.poll(() => results.cards.count()).toBeGreaterThan(12);
  await expect(results.pagination).toHaveCount(0);
  const labelled = products.find((p) => p.labels.length > 0 && /e/i.test(p.name));
  if (!labelled) throw new Error('no labelled product matches e');
  await expect(results.product(labelled.name)).toBeVisible();
});
