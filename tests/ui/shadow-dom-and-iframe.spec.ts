import { test, expect } from '../../src/fixtures/testFixtures';

test.describe('Shadow DOM & iframe Handling (Real App Pages) @regression', () => {
  test('pierces open Shadow DOM for delivery PIN estimate on product page', async ({
    productDetailsPage,
  }) => {
    await productDetailsPage.goto('keyboard');

    // Valid serviceable demo PIN
    await productDetailsPage.checkDeliveryPin('560001');
    await expect(productDetailsPage.deliveryEstimateStatus).toHaveText(
      'Estimated delivery: 2–3 business days.'
    );

    // Invalid format PIN
    await productDetailsPage.checkDeliveryPin('000123');
    await expect(productDetailsPage.deliveryEstimateStatus).toHaveText(
      'Enter a six-digit PIN code starting with 1–9.'
    );
    await expect(productDetailsPage.deliveryPinInput).toHaveAttribute(
      'aria-invalid',
      'true'
    );

    // Valid format, unserviceable demo PIN
    await productDetailsPage.checkDeliveryPin('999999');
    await expect(productDetailsPage.deliveryEstimateStatus).toHaveText(
      'Demo delivery is unavailable for this PIN code.'
    );
  });

  test('interacts with Practice delivery guide iframe on /checkout', async ({
    browser,
    baseURL,
    request,
  }) => {
    const email = process.env.TEST_USER_EMAIL;
    const password = process.env.TEST_USER_PASSWORD;

    test.skip(
      !email || !password,
      'Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env to test the real delivery-help iframe on /checkout.'
    );

    const loginRes = await request.post('/api/auth/login', {
      data: { email, password },
    });
    expect(loginRes.status()).toBe(200);

    const storageState = await request.storageState();
    const context = await browser.newContext({ baseURL, storageState });
    const page = await context.newPage();

    try {
      await page.goto('/checkout');
      await expect(page).toHaveURL(/\/checkout/);

      const frame = page.frameLocator(
        'iframe[title="Practice delivery guide"]'
      );
      const heading = frame.getByRole('heading', {
        level: 1,
        name: 'Practice delivery guide',
      });
      // Checkout only shows DeliveryHelp when the checkout form is rendered (cart non-empty).
      const hasIframe = await heading
        .isVisible({ timeout: 5_000 })
        .catch(() => false);
      test.skip(
        !hasIframe,
        'Delivery guide iframe is only rendered on /checkout when the customer has items in their cart.'
      );

      await frame.getByText('Show example delivery details').click();
      await expect(frame.locator('.example')).toContainText('560001');
      await expect(frame.locator('.example')).toContainText('Bengaluru');
    } finally {
      await context.request.post('/api/auth/logout', { data: {} });
      await context.close();
    }
  });
});
