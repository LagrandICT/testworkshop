import { expect, test } from '@playwright/test';
import { BlogPage } from './pages/blog-page.ts';
import { ContactPage } from './pages/contact-page.ts';
import { DetailPage } from './pages/detail-page.ts';
import { Footer } from './pages/footer.ts';
import { Header } from './pages/header.ts';
import { HomePage } from './pages/home-page.ts';
import { failNext } from './state.ts';

const postTitle = 'Kamperen aan de Oostveense plassen';

test('the header and footer link to Blog and Contact', async ({ page }) => {
  await new HomePage(page).goto();
  const header = new Header(page);
  const footer = new Footer(page);
  await header.viewBlog();
  await expect(page).toHaveTitle('Blog - Koninklijke Kampert Shop');
  await header.viewContact();
  await expect(page).toHaveTitle('Contact - Koninklijke Kampert Shop');
  await footer.viewBlog();
  await footer.viewContact();
  await footer.viewShop();
  await expect(footer.copyright).toBeVisible();
  const [version, copyright] = await Promise.all([footer.contentinfo.getByText(/^Versie /).boundingBox(), footer.copyright.boundingBox()]);
  if (!version || !copyright) throw new Error('a footer line has no box');
  expect(copyright.y).toBeGreaterThan(version.y);
});

test('the footer Shop link on the unfiltered catalogue scrolls to the top and focuses the heading', async ({ page }) => {
  const home = await new HomePage(page).goto();
  await expect(home.cards).toHaveCount(10);
  const footer = new Footer(page);
  await footer.shopLink.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await footer.shopLink.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(home.heading).toBeFocused();
});

test('the blog lists one post and opens /blog/blog-1', async ({ page }) => {
  const blog = await new BlogPage(page).goto();
  await expect(blog.postLinks).toHaveCount(1);
  await blog.open(postTitle);
  await expect(page).toHaveURL(/#\/blog\/blog-1$/);
  await expect(page).toHaveTitle(`${postTitle} - Koninklijke Kampert Shop`);
});

test('every product link in the post opens its product', async ({ page }) => {
  const blog = new BlogPage(page);
  await blog.gotoPost('blog-1', postTitle);
  const names = await blog.productLinks.allInnerTexts();
  expect(names).toHaveLength(9);
  for (const name of names) {
    await blog.productLink(name).click();
    await expect(new DetailPage(page).title(name)).toBeVisible();
    await page.goBack();
    await expect(blog.postHeading(postTitle)).toBeVisible();
  }
});

test('the post ends with links back to the blog and on to the shop', async ({ page }) => {
  const blog = new BlogPage(page);
  await blog.gotoPost('blog-1', postTitle);
  await expect(blog.separator).toHaveText('|');
  await blog.shopLink.click();
  await expect(new HomePage(page).titled('Alle producten')).toBeVisible();
  await blog.gotoPost('blog-1', postTitle);
  await blog.backLink.click();
  await expect(blog.heading).toBeVisible();
});

test('the thank-you page links back to the shop', async ({ page }) => {
  const contact = await new ContactPage(page).goto();
  await contact.fill();
  await contact.sendButton.click();
  await expect(contact.thanks).toBeVisible();
  await contact.shopLink.click();
  await expect(new HomePage(page).titled('Alle producten')).toBeVisible();
});

test('the contact form asks for every empty field and thanks after sending', async ({ page }) => {
  const contact = await new ContactPage(page).goto();
  await contact.sendButton.click();
  for (const field of [contact.name, contact.email, contact.message]) {
    await expect(field).toHaveAccessibleDescription('Vul dit veld in');
  }
  await expect(contact.name).toBeFocused();
  await contact.fill();
  await contact.sendButton.click();
  await expect(contact.thanks).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
  await new Header(page).contactLink.click();
  await expect(contact.name).toHaveValue('');
  await expect(contact.thanks).toHaveCount(0);
});

test('a failed contact call shows the failure notice', async ({ page }) => {
  const contact = await new ContactPage(page).goto();
  await contact.fill();
  await failNext(page, 'contact');
  await contact.sendButton.click();
  await expect(page.getByRole('alert')).toHaveText('Er ging iets mis. Probeer het later opnieuw.');
  await expect(contact.sendButton).toBeEnabled();
  await contact.sendButton.click();
  await expect(contact.thanks).toBeVisible();
});
