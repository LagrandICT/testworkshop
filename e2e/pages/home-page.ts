import { expect, type Locator, type Page } from '@playwright/test';
import { DetailPage } from './detail-page.ts';
import { SearchPage } from './search-page.ts';

export class HomePage {
  readonly heading: Locator;
  readonly heroTitle: Locator;
  readonly categories: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Alle producten', level: 1 });
    this.heroTitle = page.getByText('Klaar voor het kampeerseizoen');
    this.categories = page.getByRole('navigation', { name: 'Categorieën' });
    this.searchBox = page.getByRole('searchbox', { name: 'Zoeken' });
    this.searchButton = page.getByRole('button', { name: 'Zoek', exact: true });
  }

  async goto(): Promise<this> {
    await this.page.goto('/');
    await expect(this.heading).toBeVisible();
    return this;
  }

  category(name: string): Locator {
    return this.categories.getByRole('button', { name, exact: true });
  }

  product(name: string): Locator {
    return this.page.getByRole('link', { name: new RegExp(name) });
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

  async search(term: string): Promise<SearchPage> {
    await this.searchBox.fill(term);
    await this.searchButton.click();
    const results = new SearchPage(this.page);
    await expect(results.heading(term)).toBeVisible();
    return results;
  }
}
