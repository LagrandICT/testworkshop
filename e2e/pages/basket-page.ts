import { expect, type Locator, type Page } from '@playwright/test';
import type { CartLine } from '../../src/server/types.ts';
import { seedState } from '../state.ts';
import { anna, DeliveryPage, type DeliveryDetails } from './delivery-page.ts';
import type { ReviewPage } from './review-page.ts';

export type SummaryRow = 'subtotal' | 'discount' | 'shipping' | 'total' | 'vat';

export class BasketPage {
  readonly heading: Locator;
  readonly empty: Locator;
  readonly lineTotals: Locator;
  readonly removeButtons: Locator;
  readonly codeField: Locator;
  readonly applyButton: Locator;
  readonly codeRefused: Locator;
  readonly busy: Locator;
  readonly checkoutLink: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Winkelmandje', level: 1 });
    this.empty = page.getByText('Je winkelmandje is leeg');
    this.lineTotals = page.getByTestId('line-total');
    this.removeButtons = page.getByRole('listitem').getByRole('button', { name: /^Verwijder / });
    this.codeField = page.getByRole('textbox', { name: 'Kortingscode' });
    this.applyButton = page.getByRole('button', { name: 'Toepassen' });
    this.codeRefused = page.getByText('Deze kortingscode is niet geldig');
    this.busy = page.getByText('Even geduld...');
    this.checkoutLink = page.getByRole('link', { name: 'Afrekenen' });
  }

  async goto(): Promise<this> {
    await this.page.goto('/#/mandje');
    await expect(this.heading).toBeVisible();
    return this;
  }

  async seed(lines: CartLine[], code?: string): Promise<this> {
    await seedState(this.page, { cart: { lines, code } });
    await this.page.goto('/#/mandje');
    await this.page.reload();
    await this.page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await expect(this.heading).toBeVisible();
    return this;
  }

  product(name: string): Locator {
    return this.page.getByRole('link', { name });
  }

  quantityFor(name: string): Locator {
    return this.page.getByRole('textbox', { name: `Aantal ${name}`, exact: true });
  }

  removeFor(name: string): Locator {
    return this.page.getByRole('button', { name: `Verwijder ${name}`, exact: true });
  }

  summary(row: SummaryRow): Locator {
    return this.page.getByTestId(`summary-${row}`);
  }

  async applyCode(code: string): Promise<void> {
    await this.codeField.fill(code);
    const answer = this.page.waitForResponse((r) => r.request().method() === 'PUT' && new URL(r.url()).pathname.endsWith('/api/mandje/kortingscode'));
    await this.applyButton.click();
    expect((await answer).status(), `code ${code} refused`).toBeLessThan(300);
    await expect(this.page.getByText(`Code ${code} is toegepast`)).toBeVisible();
    await expect(this.summary('discount')).toBeVisible();
  }

  async checkout(): Promise<DeliveryPage> {
    await this.checkoutLink.click();
    const delivery = new DeliveryPage(this.page);
    await expect(delivery.heading).toBeVisible();
    return delivery;
  }

  async checkoutWith(details: DeliveryDetails = anna): Promise<ReviewPage> {
    const delivery = await this.checkout();
    await delivery.fill(details);
    return delivery.continue();
  }
}
