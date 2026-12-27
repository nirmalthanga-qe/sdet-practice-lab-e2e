import { test, expect } from '../src/fixtures/testFixtures';
import * as allure from 'allure-js-commons';

test.describe('Smoke Suite @smoke', () => {
  test('home page loads and navigates to the shop', async ({
    homePage,
    shopPage,
  }) => {
    await allure.epic('SDET Practice Lab');
    await allure.feature('Catalogue Navigation');
    await allure.severity('blocker');

    await test.step('Open home page and verify title', async () => {
      await homePage.goto();
      await expect(homePage.page).toHaveTitle(/SDET Practice Lab/);
    });

    await test.step('Navigate to shop and verify products load', async () => {
      await homePage.navigateToShop();
      await expect(shopPage.heading).toBeVisible();
      await expect(shopPage.productCountStatus).toContainText(
        /products? found/i,
        { timeout: 15_000 }
      );
    });
  });

  test('product details page renders for a known product', async ({
    productDetailsPage,
  }) => {
    await allure.epic('SDET Practice Lab');
    await allure.feature('Product Details');
    await allure.severity('critical');

    await test.step('Open keyboard product details page', async () => {
      await productDetailsPage.goto('keyboard');
      await expect(productDetailsPage.heading).toContainText(/Keyboard/i);
      await expect(productDetailsPage.backToShopLink).toBeVisible();
    });
  });
});
