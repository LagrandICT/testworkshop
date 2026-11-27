import { expect, type Locator, type Page } from '@playwright/test';
import type { SummaryRow } from './basket-page.ts';
import { OrdersPage } from './orders-page.ts';

export class ConfirmationPage {
  readonly heading: Locator;
  readonly orderId: Locator;
  readonly ordersLink: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Bedankt voor je bestelling', level: 1 });
    this.orderId = page.getByTestId('order-id');
    this.ordersLink = page.getByRole('link', { name: 'Bekijk al je bestellingen' });
  }

  async goto(orderId: string): Promise<this> {
    await this.page.goto(`/#/bevestiging/${orderId}`);
    await expect(this.heading).toBeVisible();
    return this;
  }

  summary(row: SummaryRow): Locator {
    return this.page.getByTestId(`summary-${row}`);
  }

  async viewOrders(): Promise<OrdersPage> {
    await this.ordersLink.click();
    const orders = new OrdersPage(this.page);
    await expect(orders.heading).toBeVisible();
    return orders;
  }
}
