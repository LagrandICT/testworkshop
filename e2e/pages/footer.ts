import { expect, type Locator, type Page } from '@playwright/test';
import { BlogPage } from './blog-page.ts';
import { ContactPage } from './contact-page.ts';
import { HomePage } from './home-page.ts';

export class Footer {
  readonly contentinfo: Locator;
  readonly startOverLink: Locator;
  readonly shopLink: Locator;
  readonly copyright: Locator;
  readonly blogLink: Locator;
  readonly contactLink: Locator;

  constructor(readonly page: Page) {
    this.contentinfo = page.getByRole('contentinfo');
    this.startOverLink = this.contentinfo.getByRole('link', { name: 'Shop opnieuw beginnen' });
    this.shopLink = this.contentinfo.getByRole('link', { name: 'Shop', exact: true });
    this.copyright = this.contentinfo.getByText('© 2026-2027 Quality At Speed');
    this.blogLink = this.contentinfo.getByRole('link', { name: 'Blog', exact: true });
    this.contactLink = this.contentinfo.getByRole('link', { name: 'Contact', exact: true });
  }

  version(id: string): Locator {
    return this.contentinfo.getByText(`Versie ${id}`);
  }

  async startOver(): Promise<HomePage> {
    this.page.once('dialog', (dialog) => void dialog.accept());
    await this.startOverLink.click();
    const home = new HomePage(this.page);
    await expect(home.titled('Alle producten')).toBeVisible();
    return home;
  }

  async viewShop(): Promise<HomePage> {
    await this.shopLink.click();
    const home = new HomePage(this.page);
    await expect(home.titled('Alle producten')).toBeVisible();
    return home;
  }

  async viewBlog(): Promise<BlogPage> {
    await this.blogLink.click();
    const blog = new BlogPage(this.page);
    await expect(blog.heading).toBeVisible();
    return blog;
  }

  async viewContact(): Promise<ContactPage> {
    await this.contactLink.click();
    const contact = new ContactPage(this.page);
    await expect(contact.heading).toBeVisible();
    return contact;
  }
}
