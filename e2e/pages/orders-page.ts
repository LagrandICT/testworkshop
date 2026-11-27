import { expect, type Locator, type Page } from '@playwright/test';

export class OrdersPage {
  readonly heading: Locator;
  readonly orders: Locator;
  readonly noOrders: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Mijn bestellingen', level: 1 });
    this.orders = page.getByTestId('order');
    this.noOrders = page.getByText('Je hebt nog geen bestellingen');
  }

  async goto(): Promise<this> {
    await this.page.goto('/#/bestellingen');
    await expect(this.heading).toBeVisible();
    return this;
  }

  order(orderId: string): Locator {
    return this.orders.filter({ hasText: orderId });
  }
}
