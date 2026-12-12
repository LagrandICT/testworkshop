import { expect, type Locator, type Page } from '@playwright/test';

export class BlogPage {
  readonly heading: Locator;
  readonly postLinks: Locator;
  readonly productLinks: Locator;
  readonly backLink: Locator;
  readonly separator: Locator;
  readonly shopLink: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Blog', level: 1 });
    this.postLinks = page.getByRole('main').getByRole('article').getByRole('link');
    this.productLinks = page.getByTestId('blog-body').getByRole('link');
    this.separator = page.getByRole('main').locator('span[aria-hidden="true"]');
    this.backLink = page.getByRole('link', { name: 'Terug naar de blog' });
    this.shopLink = page.getByRole('link', { name: 'Naar de shop voor meer inspiratie' });
  }

  async goto(): Promise<this> {
    await this.page.goto('/#/blog');
    await expect(this.heading).toBeVisible();
    return this;
  }

  async gotoPost(id: string, title: string): Promise<this> {
    await this.page.goto(`/#/blog/${id}`);
    await expect(this.postHeading(title)).toBeVisible();
    return this;
  }

  postHeading(title: string): Locator {
    return this.page.getByRole('heading', { name: title, level: 1 });
  }

  productLink(name: string): Locator {
    return this.productLinks.filter({ hasText: name });
  }

  async open(title: string): Promise<void> {
    await this.postLinks.filter({ hasText: title }).click();
    await expect(this.postHeading(title)).toBeVisible();
  }
}
