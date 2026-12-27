import { test, expect } from '../../src/fixtures/testFixtures';
import * as allure from 'allure-js-commons';

test.describe('Visual Regression @visual', () => {
  test('home page matches baseline screenshot', async ({ homePage, page }) => {
    await allure.epic('UI Consistency');
    await allure.feature('Visual Regression');
    await allure.severity('normal');

    await homePage.goto();
    await expect(page).toHaveScreenshot('home-page.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.03,
    });
  });

  test('shop page matches baseline screenshot', async ({ shopPage, page }) => {
    await allure.epic('UI Consistency');
    await allure.feature('Visual Regression');
    await allure.severity('normal');

    await shopPage.goto();
    await expect(page).toHaveScreenshot('shop-page.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.03,
    });
  });
});
