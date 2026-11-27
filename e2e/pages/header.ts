import { expect, type Locator, type Page } from '@playwright/test';
import { HomePage } from './home-page.ts';

export class Header {
  readonly banner: Locator;
  readonly basketLink: Locator;
  readonly ordersLink: Locator;
  readonly startOverLink: Locator;

  constructor(readonly page: Page) {
    this.banner = page.getByRole('banner');
    this.basketLink = this.banner.getByRole('link', { name: /^Winkelmandje/ });
    this.ordersLink = this.banner.getByRole('link', { name: 'Mijn bestellingen' });
    this.startOverLink = page.getByRole('link', { name: 'Shop opnieuw beginnen' });
  }

  async expectCount(count: number): Promise<void> {
    await expect(this.basketLink).toHaveAccessibleName(`Winkelmandje ${count} ${count === 1 ? 'artikel' : 'artikelen'}`);
  }

  async startOver(): Promise<HomePage> {
    this.page.once('dialog', (dialog) => void dialog.accept());
    await this.startOverLink.click();
    const home = new HomePage(this.page);
    await expect(home.heading).toBeVisible();
    return home;
  }
}
