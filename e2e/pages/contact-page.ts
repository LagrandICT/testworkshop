import { expect, type Locator, type Page } from '@playwright/test';

export class ContactPage {
  readonly heading: Locator;
  readonly name: Locator;
  readonly email: Locator;
  readonly message: Locator;
  readonly sendButton: Locator;
  readonly thanks: Locator;
  readonly shopLink: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Contact', level: 1 });
    this.name = page.getByLabel('Naam');
    this.email = page.getByLabel('E-mailadres');
    this.message = page.getByLabel('Bericht');
    this.sendButton = page.getByRole('button', { name: 'Versturen' });
    this.shopLink = page.getByRole('link', { name: 'Terug naar de shop' });
    this.thanks = page.getByRole('status').filter({ hasText: 'Bedankt voor je bericht. We reageren binnen twee werkdagen.' });
  }

  async goto(): Promise<this> {
    await this.page.goto('/#/contact');
    await expect(this.heading).toBeVisible();
    return this;
  }

  async fill(): Promise<void> {
    const fields: [Locator, string][] = [[this.name, 'Anna de Vries'], [this.email, 'anna@example.nl'], [this.message, 'Is de Tent Horizon er ook in het groen?']];
    for (const [field, value] of fields) await field.fill(value);
    for (const [field, value] of fields) await expect(field).toHaveValue(value);
  }
}
