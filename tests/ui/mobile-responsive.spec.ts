import { test, expect } from '../../src/fixtures/testFixtures';

test.describe('Responsive Layout & Navigation @regression', () => {
  test('home page has no horizontal overflow and header menu works', async ({
    homePage,
  }) => {
    await homePage.goto();
    expect(await homePage.hasHorizontalOverflow()).toBe(false);
    await homePage.openMobileMenuIfVisible();
  });

  test('shop page renders cleanly without horizontal overflow', async ({
    shopPage,
  }) => {
    await shopPage.goto();
    expect(await shopPage.hasHorizontalOverflow()).toBe(false);
    await expect(shopPage.productCards.first()).toBeVisible();
  });
});
