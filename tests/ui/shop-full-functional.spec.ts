import { test, expect } from '../../src/fixtures/testFixtures';

function parseInrPrices(texts: string[]): number[] {
  return texts
    .map((text) => text.match(/₹\s?([\d,]+(?:\.\d{1,2})?)/))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => Number(match[1].replace(/,/g, '')));
}

test.describe('Shop & Product Full Functional Coverage @regression', () => {
  test('pagination navigates between Page 1 and Page 2', async ({
    shopPage,
    page,
  }) => {
    await shopPage.goto();

    const pagination = page.getByRole('navigation', {
      name: 'Product pagination',
    });
    await expect(pagination).toBeVisible();
    await expect(pagination).toContainText(/Page 1 of/i);
    await expect(
      pagination.getByRole('button', { name: 'Previous' })
    ).toBeDisabled();

    const nextButton = pagination.getByRole('button', { name: 'Next' });
    if (await nextButton.isEnabled()) {
      await nextButton.click();
      await expect(pagination).toContainText(/Page 2 of/i);
      await expect(
        pagination.getByRole('button', { name: 'Previous' })
      ).toBeEnabled();

      await pagination.getByRole('button', { name: 'Previous' }).click();
      await expect(pagination).toContainText(/Page 1 of/i);
    }
  });

  test('sort ascending and descending orders rendered card prices', async ({
    shopPage,
  }) => {
    await shopPage.goto();

    await shopPage.selectSort('price-asc');
    await expect(shopPage.productCards.first()).toBeVisible();
    const ascTexts = await shopPage.productCards.allInnerTexts();
    const ascPrices = parseInrPrices(ascTexts);
    expect(ascPrices.length).toBeGreaterThan(1);
    expect(ascPrices).toEqual([...ascPrices].sort((a, b) => a - b));

    await shopPage.selectSort('price-desc');
    await expect(shopPage.productCards.first()).toBeVisible();
    const descTexts = await shopPage.productCards.allInnerTexts();
    const descPrices = parseInrPrices(descTexts);
    expect(descPrices.length).toBeGreaterThan(1);
    expect(descPrices).toEqual([...descPrices].sort((a, b) => b - a));
  });

  test('product comparison enforces 3-product limit, remove, and clear', async ({
    shopPage,
    page,
  }) => {
    await shopPage.goto();

    const checkboxes = page.locator(
      'article.product-card input[type="checkbox"]'
    );
    const totalVisible = await checkboxes.count();
    expect(totalVisible).toBeGreaterThanOrEqual(4);

    // Select first 3 products
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();
    await checkboxes.nth(2).check();

    const comparison = page.locator('section.product-comparison');
    await expect(comparison).toBeVisible();
    await expect(comparison).toHaveAttribute('data-product-count', '3');

    // 4th checkbox should now be disabled
    await expect(checkboxes.nth(3)).toBeDisabled();

    // Remove 1 item from the comparison table
    await comparison
      .getByRole('button', { name: /Remove .* from comparison/i })
      .first()
      .click();
    await expect(comparison).toHaveAttribute('data-product-count', '2');
    await expect(checkboxes.nth(3)).toBeEnabled();

    // Clear all comparisons
    await comparison.getByRole('button', { name: 'Clear comparison' }).click();
    await expect(comparison).toBeHidden();
  });

  test('cart supports increase, decrease, cancel clear modal, and confirm clear', async ({
    shopPage,
    page,
  }) => {
    await shopPage.goto();
    await shopPage.addProductToCart('Orbit Mechanical Keyboard');
    await expect(shopPage.cartStatus).toContainText(/1\s+item/i);

    await page.goto('/cart');
    await expect(
      page.getByRole('heading', { level: 1, name: /Review your cart/i })
    ).toBeVisible();

    const increaseBtn = page.getByRole('button', {
      name: /Increase quantity of Orbit Mechanical Keyboard/i,
    });
    const decreaseBtn = page.getByRole('button', {
      name: /Decrease quantity of Orbit Mechanical Keyboard/i,
    });

    await increaseBtn.click();
    await expect(
      page.locator('.cart-quantity-controls span').first()
    ).toHaveText('2');

    await decreaseBtn.click();
    await expect(
      page.locator('.cart-quantity-controls span').first()
    ).toHaveText('1');

    // Open confirmation dialog and cancel
    await page.getByRole('button', { name: 'Clear cart' }).click();
    const dialog = page.getByRole('dialog', { name: 'Clear your cart?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('.cart-item')).toHaveCount(1);

    // Confirm clearing cart
    await page.getByRole('button', { name: 'Clear cart' }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Yes, clear cart' }).click();
    await expect(page.getByText(/Your cart is empty/i)).toBeVisible();
  });

  test('cart supports removing a single item', async ({ shopPage, page }) => {
    await shopPage.goto();
    await shopPage.addProductToCart('Orbit Mechanical Keyboard');

    await page.goto('/cart');
    await page
      .getByRole('button', {
        name: /Remove Orbit Mechanical Keyboard from cart/i,
      })
      .click();
    await expect(page.getByText(/Your cart is empty/i)).toBeVisible();
  });

  test('product details accordions expand and show policy information', async ({
    productDetailsPage,
    page,
  }) => {
    await productDetailsPage.goto('keyboard');

    const sections = [
      {
        summary: 'Delivery information',
        text: /fictional delivery address/i,
      },
      {
        summary: 'Payment information',
        text: /All payments are simulated/i,
      },
      {
        summary: 'Stock and your cart',
        text: /does not reserve stock/i,
      },
    ];

    for (const section of sections) {
      await page.getByText(section.summary, { exact: true }).click();
      await expect(page.getByText(section.text)).toBeVisible();
    }
  });
});
