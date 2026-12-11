import { expect, type Locator, type Page } from '@playwright/test';

export class SearchPage {
  readonly cards: Locator;
  readonly cardLabels: Locator;
  readonly pagination: Locator;

  constructor(readonly page: Page) {
    this.cards = page.getByRole('main').getByRole('listitem');
    this.cardLabels = this.cards.getByTestId('card-label');
    this.pagination = page.getByRole('navigation', { name: "Pagina's" });
  }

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
    return this.page.getByRole('link', { name });
  }
}
