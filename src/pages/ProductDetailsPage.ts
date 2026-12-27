import {
  type FrameLocator,
  type Locator,
  type Page,
  expect,
} from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductDetailsPage extends BasePage {
  readonly heading: Locator;
  readonly backToShopLink: Locator;
  readonly deliveryHelpFrame: FrameLocator;
  // Shadow DOM elements inside DeliveryEstimate (auto-pierced by Playwright)
  readonly deliveryPinInput: Locator;
  readonly checkDeliveryButton: Locator;
  readonly deliveryEstimateStatus: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.locator('#product-details-title');
    this.backToShopLink = page.getByRole('link', { name: /Back to shop/i });
    this.deliveryHelpFrame = page.frameLocator(
      'iframe[title="Practice delivery guide"]'
    );
    this.deliveryPinInput = page.getByLabel('Delivery PIN code');
    this.checkDeliveryButton = page.getByRole('button', {
      name: 'Check delivery',
    });
    this.deliveryEstimateStatus = page.locator('#estimate-result');
  }

  async goto(productId: string): Promise<void> {
    await this.page.goto(`/shop/${encodeURIComponent(productId)}`);
    await expect(this.heading).toBeVisible();
  }

  async checkDeliveryPin(pin: string): Promise<void> {
    await this.deliveryPinInput.fill(pin);
    await this.checkDeliveryButton.click();
  }
}
