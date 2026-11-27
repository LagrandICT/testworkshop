import { expect, type Locator, type Page } from '@playwright/test';
import { HomePage } from './home-page.ts';

export class Footer {
  readonly contentinfo: Locator;
  readonly startOverLink: Locator;

  constructor(readonly page: Page) {
    this.contentinfo = page.getByRole('contentinfo');
    this.startOverLink = this.contentinfo.getByRole('link', { name: 'Shop opnieuw beginnen' });
  }

  version(id: string): Locator {
    return this.contentinfo.getByText(`Versie ${id}`);
  }

  async startOver(): Promise<HomePage> {
    this.page.once('dialog', (dialog) => void dialog.accept());
    await this.startOverLink.click();
    const home = new HomePage(this.page);
    await expect(home.heading).toBeVisible();
    return home;
  }
}
