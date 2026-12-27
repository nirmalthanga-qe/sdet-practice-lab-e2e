import { type Locator, type Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class ShopPage extends BasePage {
  readonly heading: Locator;
  readonly searchInput: Locator;
  readonly categorySelect: Locator;
  readonly sortSelect: Locator;
  readonly maxPriceSlider: Locator;
  readonly inStockSwitch: Locator;
  readonly resetFiltersButton: Locator;
  readonly productCountStatus: Locator;
  readonly cartToggleButton: Locator;
  readonly cartStatus: Locator;
  readonly productCards: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', {
      level: 1,
      name: /Explore the collection/i,
    });
    this.searchInput = page.getByRole('combobox', { name: /Search products/i });
    this.categorySelect = page.getByLabel('Category');
    this.sortSelect = page.getByLabel('Sort by');
    this.maxPriceSlider = page.getByLabel('Maximum price');
    this.inStockSwitch = page.getByRole('switch', { name: 'In stock only' });
    this.resetFiltersButton = page.getByRole('button', {
      name: 'Reset filters',
    });
    this.productCountStatus = page
      .locator('.product-count[role="status"]')
      .first();
    this.cartToggleButton = page.locator('.cart-toggle-button');
    this.cartStatus = page.locator('.cart-summary [role="status"]');
    this.productCards = page.locator('article.product-card');
  }

  async goto(): Promise<void> {
    await this.page.goto('/shop');
    await expect(this.heading).toBeVisible();
    await expect(this.productCountStatus).toContainText(/products? found/i, {
      timeout: 15_000,
    });
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await expect(this.productCountStatus).toContainText(/products? found/i);
  }

  async selectCategory(category: string): Promise<void> {
    await this.categorySelect.selectOption(category);
    await expect(this.productCountStatus).toContainText(/products? found/i);
  }

  async selectSort(
    sortValue: 'default' | 'price-asc' | 'price-desc'
  ): Promise<void> {
    await this.sortSelect.selectOption(sortValue);
    await expect(this.productCountStatus).toContainText(/products? found/i);
  }

  async toggleInStockOnly(checked: boolean): Promise<void> {
    const isCurrentlyChecked = await this.inStockSwitch.isChecked();
    if (isCurrentlyChecked !== checked) {
      await this.page.locator('label.stock-switch').click();
    }
    if (checked) {
      await expect(this.inStockSwitch).toBeChecked();
    } else {
      await expect(this.inStockSwitch).not.toBeChecked();
    }
    await expect(this.productCountStatus).toContainText(/products? found/i, {
      timeout: 15_000,
    });
  }

  async setMaxPricePaise(paise: number): Promise<void> {
    await this.maxPriceSlider.fill(String(paise));
    await expect(this.productCountStatus).toContainText(/products? found/i);
  }

  async resetFilters(): Promise<void> {
    await this.resetFiltersButton.click();
    await expect(this.inStockSwitch).not.toBeChecked();
    await expect(this.searchInput).toHaveValue('');
  }

  async addProductToCart(productName: string): Promise<void> {
    const card = this.productCards.filter({ hasText: productName }).first();
    await card.getByRole('button', { name: /Add to cart/i }).click();
  }

  async toggleCompareProduct(productName: string): Promise<void> {
    await this.page
      .getByRole('checkbox', { name: `Compare ${productName}` })
      .click();
  }

  async openProductDetails(productName: string): Promise<void> {
    await this.page.getByRole('link', { name: productName }).click();
    await expect(this.page).toHaveURL(/\/shop\/.+/);
  }
}
