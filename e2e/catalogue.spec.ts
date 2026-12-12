import { expect, test, type Locator } from '@playwright/test';
import { products } from '../src/server/catalogue.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import type { Label, Product } from '../src/server/types.ts';

const names = (list: Product[]): string[] => list.map((p) => p.name);
const byPrice = (up: boolean): Product[] => [...products].sort((a, b) => (up ? a.price - b.price : b.price - a.price));
const withLabel = (label: Label): Product[] => products.filter((p) => p.labels.includes(label));
const apiFailed = 'Er ging iets mis. Probeer het later opnieuw.';

test('pages Alle into four pages with ten, ten, ten and eight cards @P1', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expect(home.count).toHaveText('38 producten');
  await expect(home.pageOf).toHaveText('Pagina 1 van 4');
  await expect(home.cards).toContainText(names(products.slice(0, 10)));
  for (const [n, from, to] of [[2, 10, 20], [3, 20, 30], [4, 30, 38]] as const) {
    await home.goToPage(n);
    await expect(home.pageOf).toHaveText(`Pagina ${n} van 4`);
    await expect(home.cards).toHaveCount(to - from);
    await expect(home.cards).toContainText(names(products.slice(from, to)));
  }
});

test('sorts by price ascending and descending @P2', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await home.sortBy('Prijs oplopend');
  await expect(home.cards).toContainText(names(byPrice(true).slice(0, 10)));
  await home.sortBy('Prijs aflopend');
  await expect(home.cards).toContainText(names(byPrice(false).slice(0, 10)));
});

test('filters on Nieuw and combines it with a category @P4', async ({ page }) => {
  const home = await new HomePage(page).goto();
  const nieuw = withLabel('nieuw');
  await home.labelFilter('Nieuw').click();
  await expect(home.labelFilter('Nieuw')).toHaveAttribute('aria-pressed', 'true');
  await expect(home.count).toHaveText(`${nieuw.length} producten`);
  await expect(home.pageOf).toHaveText('Pagina 1 van 2');
  await expect(home.cards).toHaveCount(10);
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
  await expect(home.titled('Populaire producten')).toBeVisible();
  await expect(home.sorting).toHaveValue('naam');
  await expect(home.cards).toHaveCount(populair.length - 10);
  await expect(home.cards).toContainText(names(populair.slice(10)));
});

test('a new filter or sort goes back to page 1', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await home.goToPage(2);
  await home.filterBy('Kamperen');
  await expect(home.pageOf).toHaveText('Pagina 1 van 2');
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
    await expect(home.cards).toHaveCount(10);
  });
}

test('unknown sortering and label fall back to the full list', async ({ page }) => {
  const home = new HomePage(page);
  await page.goto('/#/?sortering=zomaar&label=blauw');
  await expect(home.count).toHaveText('38 producten');
  await expect(home.cards).toContainText(names(products.slice(0, 10)));
  await expect(home.sorting).toHaveValue('standaard');
  for (const name of ['Nieuw', 'Populair']) await expect(home.labelFilter(name)).toHaveAttribute('aria-pressed', 'false');
});

test('pagina=99 shows the easter egg with the codeword', async ({ page }) => {
  await page.goto('/#/?pagina=99');
  const heading = page.getByRole('heading', { name: 'I got 99 problems, but a bug ain\'t one.', level: 1 });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveAttribute('lang', 'en');
  await expect(page.getByText('Jij bent verder gekomen dan de kaart reikt.')).toBeVisible();
  await expect(page.getByText('Codewoord: Luchtballon')).toBeVisible();
  await expect(page.getByTestId('egg-art')).toBeAttached();
  await expect(page.getByText(apiFailed)).toHaveCount(0);
});

test('search shows labels and all hits on one page, also for the term e', async ({ page }) => {
  await new HomePage(page).goto();
  const results = await new Header(page).search('e');
  await expect(results.cardLabels.first()).toBeVisible();
  await expect.poll(() => results.cards.count()).toBeGreaterThan(10);
  await expect(results.pagination).toHaveCount(0);
  const labelled = products.find((p) => p.labels.length > 0 && /e/i.test(p.name));
  if (!labelled) throw new Error('no labelled product matches e');
  await expect(results.product(labelled.name)).toBeVisible();
});

async function expectStickersApart(stickers: Locator): Promise<void> {
  await expect(stickers).toHaveText(['Nieuw', 'Populair']);
  const [first, second] = await Promise.all([stickers.nth(0).boundingBox(), stickers.nth(1).boundingBox()]);
  if (!first || !second) throw new Error('a sticker has no box');
  const apart = first.x + first.width <= second.x || second.x + second.width <= first.x || first.y + first.height <= second.y || second.y + second.height <= first.y;
  expect(apart).toBe(true);
}

test('shows both stickers of Jas Rots next to each other on the grid and on the search results', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await home.goToPage(Math.floor(products.findIndex((p) => p.name === 'Jas Rots') / 10) + 1);
  await expectStickersApart(home.label('Jas Rots'));
  const results = await new Header(page).search('Jas Rots');
  await expectStickersApart(results.cardLabels);
});

test('moves focus to the heading after a page link, a filter and a sort', async ({ page }) => {
  const home = await new HomePage(page).goto();
  const focused = (): Promise<string> => page.evaluate(() => document.activeElement?.tagName ?? '');
  await home.pageLink(2).focus();
  await page.keyboard.press('Enter');
  await expect(home.pageOf).toHaveText('Pagina 2 van 4');
  await expect(home.heading).toBeFocused();
  await home.labelFilter('Nieuw').focus();
  await page.keyboard.press('Enter');
  await expect(home.labelFilter('Nieuw')).toHaveAttribute('aria-pressed', 'true');
  await expect(home.heading).toBeFocused();
  await home.sorting.focus();
  await home.sortBy('Prijs oplopend');
  await expect(home.heading).toBeFocused();
  expect(await focused()).toBe('H1');
});

test('the heading and the page title follow the filter', async ({ page }) => {
  const home = await new HomePage(page).goto();
  const expectTitle = async (heading: string): Promise<void> => {
    await expect(home.titled(heading)).toBeVisible();
    await expect(page).toHaveTitle(`${heading} - Koninklijke Kampert Shop`);
  };
  await expectTitle('Alle producten');
  await home.filterBy('Truien en shirts');
  await expectTitle('Truien en shirts');
  await home.filterBy('Alle');
  await home.labelFilter('Populair').click();
  await expectTitle('Populaire producten');
  await home.labelFilter('Populair').click();
  await home.labelFilter('Nieuw').click();
  await expectTitle('Nieuwe producten');
  await home.filterBy('Jassen');
  await expectTitle('Nieuw in Jassen');
  await home.labelFilter('Nieuw').click();
  await home.labelFilter('Populair').click();
  await home.filterBy('Kamperen');
  await expectTitle('Populair in Kamperen');
});
