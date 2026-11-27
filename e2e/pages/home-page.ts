import { expect, type Locator, type Page } from '@playwright/test';
import type { BasketPage } from './basket-page.ts';
import { DetailPage } from './detail-page.ts';

export class HomePage {
  readonly heading: Locator;
  readonly heroText: Locator;
  readonly categories: Locator;
  readonly heroArt: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Alle producten', level: 1 });
    this.heroText = page.getByText('Klaar voor het kampeerseizoen');
    this.categories = page.getByRole('navigation', { name: 'Categorieën' });
    this.heroArt = page.getByTestId('hero-art');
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
