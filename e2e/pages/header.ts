import { expect, type Locator, type Page } from '@playwright/test';
import { BasketPage } from './basket-page.ts';
import { OrdersPage } from './orders-page.ts';
import { SearchPage } from './search-page.ts';

export class Header {
  readonly banner: Locator;
  readonly basketLink: Locator;
  readonly ordersLink: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  readonly badge: Locator;

  constructor(readonly page: Page) {
    this.banner = page.getByRole('banner');
    this.basketLink = this.banner.getByRole('link', { name: /^Winkelmandje/ });
    this.ordersLink = this.banner.getByRole('link', { name: 'Mijn bestellingen' });
    this.searchBox = this.banner.getByRole('searchbox', { name: 'Zoeken' });
    this.searchButton = this.banner.getByRole('button', { name: 'Zoek', exact: true });
    this.badge = page.getByTestId('basket-count');
  }

  async expectCount(count: number): Promise<void> {
    await expect(this.basketLink).toHaveAccessibleName(`Winkelmandje ${count} ${count === 1 ? 'artikel' : 'artikelen'}`);
  }

  async search(term: string): Promise<SearchPage> {
    await this.searchBox.fill(term);
    await this.searchButton.click();
    const results = new SearchPage(this.page);
    await expect(results.heading(term)).toBeVisible();
    return results;
  }

  async viewBasket(): Promise<BasketPage> {
    await this.basketLink.click();
    const basket = new BasketPage(this.page);
    await expect(basket.heading).toBeVisible();
    return basket;
  }

  async viewOrders(): Promise<OrdersPage> {
    await this.ordersLink.click();
    const orders = new OrdersPage(this.page);
    await expect(orders.heading).toBeVisible();
    return orders;
  }
}
