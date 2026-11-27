import { expect, type Locator, type Page } from '@playwright/test';
import { ConfirmationPage } from './confirmation-page.ts';

export class PaymentPage {
  readonly heading: Locator;
  readonly amount: Locator;
  readonly successButton: Locator;
  readonly failButton: Locator;
  readonly cancelButton: Locator;
  readonly noReplyButton: Locator;
  readonly failedMessage: Locator;
  readonly cancelledMessage: Locator;
  readonly waitingMessage: Locator;
  readonly backToBasketLink: Locator;
  readonly gatewayTrace: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Oefenbank', level: 1 });
    this.amount = page.getByTestId('bank-amount');
    this.successButton = page.getByRole('button', { name: 'Betaling gelukt', exact: true });
    this.failButton = page.getByRole('button', { name: 'Betaling mislukt', exact: true });
    this.cancelButton = page.getByRole('button', { name: 'Annuleren', exact: true });
    this.noReplyButton = page.getByRole('button', { name: 'Geen reactie', exact: true });
    this.failedMessage = page.getByText('Je betaling is niet gelukt');
    this.cancelledMessage = page.getByText('Betaling geannuleerd');
    this.waitingMessage = page.getByText('We wachten op de bank');
    this.gatewayTrace = page.getByTestId('gateway-trace');
    this.backToBasketLink = page.getByRole('link', { name: 'Terug naar winkelmandje' });
  }

  async goto(orderId: string): Promise<this> {
    await this.page.goto(`/#/bank/${orderId}`);
    await expect(this.heading).toBeVisible();
    return this;
  }

  async succeed(): Promise<ConfirmationPage> {
    await this.successButton.click();
    const confirmation = new ConfirmationPage(this.page);
    await expect(confirmation.heading).toBeVisible();
    return confirmation;
  }

  async fail(): Promise<void> {
    await this.failButton.click();
    await expect(this.backToBasketLink).toBeVisible();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
    await expect(this.cancelledMessage).toBeVisible();
  }

  async noReply(): Promise<void> {
    await this.noReplyButton.click();
    await expect(this.waitingMessage).toBeVisible();
  }

  async expectNoBankButtons(): Promise<void> {
    await expect(this.heading).toBeVisible();
    for (const button of [this.successButton, this.failButton, this.cancelButton, this.noReplyButton]) await expect(button).toHaveCount(0);
  }
}
