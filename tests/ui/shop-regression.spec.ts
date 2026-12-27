import { test, expect } from '../../src/fixtures/testFixtures';

test.describe('Shop Regression Suite @regression', () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.goto();
  });

  test('searches products using combobox and shows matching results', async ({
    shopPage,
  }) => {
    await shopPage.search('Orbit');

    await expect(
      shopPage.productCards.filter({ hasText: 'Orbit Mechanical Keyboard' })
    ).toBeVisible();
    await expect(shopPage.productCountStatus).toContainText(
      /2 products found/i
    );
  });

  test('filters by category and sorts by price ascending', async ({
    shopPage,
  }) => {
    const options = await shopPage.categorySelect
      .locator('option')
      .allTextContents();
    const firstCategory = options.find(
      (label) => label.trim() !== '' && !/all categories/i.test(label)
    );
    expect(firstCategory).toBeTruthy();

    await shopPage.selectCategory(firstCategory!);
    await shopPage.selectSort('price-asc');
    await expect(shopPage.productCountStatus).toContainText(/products? found/i);
  });

  test('toggles in-stock switch, adjusts max price slider, and resets filters', async ({
    shopPage,
  }) => {
    await shopPage.toggleInStockOnly(true);
    await shopPage.setMaxPricePaise(500000);
    await shopPage.resetFilters();

    await expect(shopPage.inStockSwitch).not.toBeChecked();
    await expect(shopPage.productCountStatus).toContainText(/products? found/i);
  });

  test('adds a product to the guest cart and opens the cart panel', async ({
    shopPage,
  }) => {
    await shopPage.addProductToCart('Orbit Mechanical Keyboard');
    await expect(shopPage.cartStatus).toContainText(/1\s+item/i);

    await shopPage.cartToggleButton.click();
    await expect(shopPage.cartToggleButton).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await expect(shopPage.page.locator('#cart-panel')).toContainText(
      'Orbit Mechanical Keyboard'
    );
  });

  test('selects products for comparison and opens product details', async ({
    shopPage,
    productDetailsPage,
  }) => {
    await shopPage.toggleCompareProduct('Orbit Mechanical Keyboard');
    await shopPage.openProductDetails('Orbit Mechanical Keyboard');
    await expect(productDetailsPage.heading).toHaveText(
      'Orbit Mechanical Keyboard'
    );
  });
});
