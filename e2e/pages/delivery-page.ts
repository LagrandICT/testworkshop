import { expect, type Locator, type Page } from '@playwright/test';
import { ReviewPage } from './review-page.ts';

export interface DeliveryDetails { name: string; street: string; postcode: string; city: string; email: string }

export const anna: DeliveryDetails = { name: 'Anna de Vries', street: 'Dorpsstraat 12', postcode: '1234 AB', city: 'Utrecht', email: 'anna@example.nl' };

export class DeliveryPage {
  readonly heading: Locator;
  readonly name: Locator;
  readonly street: Locator;
  readonly postcode: Locator;
  readonly city: Locator;
  readonly email: Locator;
  readonly deliveryDate: Locator;
  readonly continueButton: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Bezorging', level: 1 });
    this.name = page.getByLabel('Naam');
    this.street = page.getByLabel('Straat en huisnummer');
    this.postcode = page.getByLabel('Postcode');
    this.city = page.getByLabel('Plaats');
    this.email = page.getByLabel('E-mailadres');
    this.deliveryDate = page.getByLabel('Bezorgdatum');
    this.continueButton = page.getByRole('button', { name: 'Verder naar betalen' });
  }

  async goto(): Promise<this> {
    await this.page.goto('/#/bezorging');
    await expect(this.heading).toBeVisible();
    return this;
  }

  async fill(details: DeliveryDetails = anna): Promise<void> {
    const fields: [Locator, string][] = [[this.name, details.name], [this.street, details.street], [this.postcode, details.postcode], [this.city, details.city], [this.email, details.email]];
    for (const [field, value] of fields) await field.fill(value);
    for (const [field, value] of fields) await expect(field).toHaveValue(value);
  }

  async continue(): Promise<ReviewPage> {
    await this.continueButton.click();
    const review = new ReviewPage(this.page);
    await expect(review.heading).toBeVisible();
    return review;
  }
}
