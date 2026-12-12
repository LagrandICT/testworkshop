import { expect, type Locator, type Page } from '@playwright/test';
import type { BasketPage } from './basket-page.ts';
import { DetailPage } from './detail-page.ts';

export class HomePage {
  readonly heading: Locator;
  readonly heroText: Locator;
  readonly categories: Locator;
  readonly heroArt: Locator;
  readonly labels: Locator;
  readonly sorting: Locator;
  readonly count: Locator;
  readonly cards: Locator;
  readonly pagination: Locator;
  readonly pageOf: Locator;
  readonly missing: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.heroText = page.getByText('Klaar voor het kampeerseizoen');
    this.categories = page.getByRole('navigation', { name: 'Categorieën' });
    this.heroArt = page.getByTestId('hero-art');
    this.labels = page.getByRole('group', { name: 'Labels' });
    this.sorting = page.getByLabel('Sorteren');
    this.count = page.getByText(/^\d+ producten?$/);
    this.cards = page.getByRole('main').getByRole('listitem');
    this.pagination = page.getByRole('navigation', { name: "Pagina's" });
    this.pageOf = this.pagination.getByText(/^Pagina \d+ van \d+$/);
    this.missing = page.getByText('Deze pagina bestaat niet');
  }

  async goto(): Promise<this> {
    await this.page.goto('/');
    await expect(this.titled('Alle producten')).toBeVisible();
    return this;
  }

  titled(name: string): Locator {
    return this.page.getByRole('heading', { name, level: 1, exact: true });
  }

  category(name: string): Locator {
    return this.categories.getByRole('button', { name, exact: true });
  }

  labelFilter(name: string): Locator {
    return this.labels.getByRole('button', { name, exact: true });
  }

  async sortBy(option: string): Promise<void> {
    await this.sorting.selectOption({ label: option });
  }

  pageLink(n: number): Locator {
    return this.pagination.getByRole('link', { name: String(n), exact: true });
  }

  async goToPage(n: number): Promise<void> {
    await this.pageLink(n).click();
    await expect(this.pageLink(n)).toHaveAttribute('aria-current', 'page');
  }

  product(name: string): Locator {
    return this.page.getByRole('link', { name });
  }

  label(name: string): Locator {
    return this.page.getByRole('listitem').filter({ has: this.product(name) }).getByTestId('card-label');
  }

  async filterBy(name: string): Promise<void> {
    await this.category(name).click();
    await expect(this.category(name)).toHaveAttribute('aria-pressed', 'true');
  }

  async open(name: string): Promise<DetailPage> {
    await this.product(name).click();
    const detail = new DetailPage(this.page);
    await expect(detail.title(name)).toBeVisible();
    return detail;
  }

  async addToBasket(name: string, size?: string): Promise<BasketPage> {
    const detail = await this.open(name);
    await detail.add(size);
    return detail.viewBasket();
  }
}
