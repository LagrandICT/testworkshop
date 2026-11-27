import { expect, type Locator, type Page } from '@playwright/test';

export class SearchPage {
  constructor(readonly page: Page) {}

  async goto(term: string): Promise<this> {
    await this.page.goto(`/#/zoeken?q=${term}`);
    await expect(this.heading(term)).toBeVisible();
    return this;
  }

  heading(term: string): Locator {
    return this.page.getByRole('heading', { name: `Zoekresultaten voor "${term}"`, level: 1 });
  }

  noResults(term: string): Locator {
    return this.page.getByText(`Geen producten gevonden voor "${term}"`);
  }

  product(name: string): Locator {
    return this.page.getByRole('link', { name: new RegExp(name) });
  }
}
