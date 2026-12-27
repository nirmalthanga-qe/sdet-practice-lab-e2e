import { type Locator, type Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  readonly heroHeading: Locator;
  readonly shopCtaLink: Locator;

  constructor(page: Page) {
    super(page);
    this.heroHeading = page.getByRole('heading', {
      level: 1,
      name: /Everyday essentials/i,
    });
    this.shopCtaLink = page
      .getByRole('link', { name: /Browse|Shop|Explore/i })
      .first();
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
    await expect(this.heroHeading).toBeVisible();
  }

  async navigateToShop(): Promise<void> {
    await this.shopCtaLink.click();
    await expect(this.page).toHaveURL(/\/shop/);
  }
}
