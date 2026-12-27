import { type Locator, type Page, expect } from '@playwright/test';

export abstract class BasePage {
  readonly page: Page;
  readonly brandLink: Locator;
  readonly mobileMenuButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.brandLink = page.getByRole('link', {
      name: /SDET Practice Lab home/i,
    });
    this.mobileMenuButton = page.getByRole('button', { name: 'Main menu' });
  }

  async openMobileMenuIfVisible(): Promise<void> {
    if (await this.mobileMenuButton.isVisible()) {
      await this.mobileMenuButton.click();
      await expect(this.mobileMenuButton).toHaveAttribute(
        'aria-expanded',
        'true'
      );
    }
  }

  async hasHorizontalOverflow(): Promise<boolean> {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
  }
}
