import { test, expect } from '../../src/fixtures/testFixtures';
import path from 'path';
import {
  createMockUser,
  loadInventoryCsv,
} from '../../src/utils/testDataFactory';

const csvPath = path.resolve(__dirname, '../../src/data/sample-inventory.csv');
const inventoryRows = loadInventoryCsv(csvPath);

test.describe('CSV-Parse, Faker & Luxon Demo @regression', () => {
  for (const row of inventoryRows) {
    test(`CSV row product "${row.productId}" renders on product details page`, async ({
      productDetailsPage,
    }) => {
      await productDetailsPage.goto(row.productId);
      await expect(productDetailsPage.heading).toBeVisible();
      expect(row.stock).toBeGreaterThanOrEqual(0);
    });
  }

  test('fills registration form with Faker + Luxon generated data (no submit)', async ({
    authPage,
  }) => {
    const mockUser = createMockUser();

    await authPage.gotoRegister();
    await authPage.registerNameInput.fill(mockUser.fullName);
    await authPage.registerEmailInput.fill(mockUser.email);
    await authPage.registerPasswordInput.fill(mockUser.password);
    await authPage.registerConfirmPasswordInput.fill(mockUser.password);

    await expect(authPage.registerNameInput).toHaveValue(mockUser.fullName);
    await expect(authPage.registerEmailInput).toHaveValue(mockUser.email);
    expect(mockUser.deliveryDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
