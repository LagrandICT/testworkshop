import { expect, type Locator, type Page } from '@playwright/test';
import type { SummaryRow } from './basket-page.ts';
import { PaymentPage } from './payment-page.ts';

export class ReviewPage {
  readonly heading: Locator;
  readonly payButton: Locator;
  readonly changeLink: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Overzicht en betalen', level: 1 });
    this.changeLink = page.getByRole('paragraph').getByRole('link', { name: 'Wijzigen' });
    this.payButton = page.getByRole('button', { name: 'Betalen', exact: true });
  }

  async goto(): Promise<this> {
    await this.page.goto('/#/betalen');
    await expect(this.heading).toBeVisible();
    return this;
  }

  summary(row: SummaryRow): Locator {
    return this.page.getByTestId(`summary-${row}`);
  }

  async pay(): Promise<PaymentPage> {
    await this.payButton.click();
    const bank = new PaymentPage(this.page);
    await expect(bank.heading).toBeVisible();
    return bank;
  }
}
