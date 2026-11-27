import { expect, type Locator, type Page } from '@playwright/test';
import { BasketPage } from './basket-page.ts';

export class DetailPage {
  readonly sizes: Locator;
  readonly sizeOptions: Locator;
  readonly image: Locator;
  readonly addButton: Locator;
  readonly added: Locator;
  readonly viewBasketLink: Locator;
  readonly chooseSizeFirst: Locator;
  readonly soldOut: Locator;
  readonly busy: Locator;
  readonly features: Locator;
  readonly specs: Locator;
  readonly reviews: Locator;

  constructor(readonly page: Page) {
    this.sizes = page.getByRole('group', { name: 'Maat' });
    this.sizeOptions = page.getByTestId('size-option');
    this.image = page.getByTestId('product-image');
    this.addButton = page.getByRole('button', { name: 'In winkelmandje' });
    this.added = page.getByText('Toegevoegd');
    this.viewBasketLink = page.getByRole('link', { name: 'Bekijk winkelmandje' });
    this.chooseSizeFirst = page.getByText('Kies eerst een maat');
    this.soldOut = page.getByText('Uitverkocht');
    this.busy = page.getByText('Even geduld...');
    this.features = page.getByRole('region', { name: 'Kenmerken' }).getByRole('listitem');
    this.specs = page.getByRole('region', { name: 'Specificaties' });
    this.reviews = page.getByRole('region', { name: 'Reviews' }).getByRole('listitem');
  }

  async goto(id: string, name: string): Promise<this> {
    await this.page.goto(`/#/product/${id}`);
    await expect(this.title(name)).toBeVisible();
    return this;
  }

  title(name: string): Locator {
    return this.page.getByRole('heading', { name, level: 1 });
  }

  size(size: string): Locator {
    return this.page.getByRole('radio', { name: size, exact: true });
  }

  stockLeft(count: number): Locator {
    return this.page.getByText(`Nog ${count} op voorraad`);
  }

  async add(size?: string): Promise<void> {
    if (size) await this.size(size).check();
    const answer = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/api/mandje/regels'));
    await this.addButton.click();
    expect((await answer).status(), `add ${size ?? ''} refused`).toBeLessThan(300);
    await expect(this.added).toBeVisible();
  }

  async viewBasket(): Promise<BasketPage> {
    await this.viewBasketLink.click();
    const basket = new BasketPage(this.page);
    await expect(basket.heading).toBeVisible();
    return basket;
  }
}
