import { test, expect } from '../../src/fixtures/testFixtures';
import testData from '../../src/data/testData.json';

test.describe('Data-Driven UI Tests @regression', () => {
  for (const data of testData.searchCases) {
    test(`search "${data.query}" shows "${data.expectedCountText}"`, async ({
      shopPage,
    }) => {
      await shopPage.goto();
      await shopPage.search(data.query);

      await expect(shopPage.productCountStatus).toContainText(
        data.expectedCountText
      );
      if (data.expectedProduct) {
        await expect(
          shopPage.productCards.filter({ hasText: data.expectedProduct })
        ).toBeVisible();
      }
    });
  }

  for (const data of testData.pinCases) {
    test(`Shadow DOM delivery PIN (${data.label}: ${data.pin})`, async ({
      productDetailsPage,
    }) => {
      await productDetailsPage.goto('keyboard');
      await productDetailsPage.checkDeliveryPin(data.pin);

      await expect(productDetailsPage.deliveryEstimateStatus).toHaveText(
        data.expectedMessage
      );
      await expect(productDetailsPage.deliveryPinInput).toHaveAttribute(
        'aria-invalid',
        String(data.expectInvalid)
      );
    });
  }
});
