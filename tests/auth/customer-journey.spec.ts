import { test, expect } from '../../src/fixtures/testFixtures';

test.describe('Authenticated Customer Journey @regression', () => {
  test('visits wishlist, checkout, and orders with authenticated session', async ({
    browser,
    baseURL,
    request,
  }) => {
    const email = process.env.TEST_USER_EMAIL;
    const password = process.env.TEST_USER_PASSWORD;

    test.skip(
      !email || !password,
      'Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env to run full authenticated customer journey.'
    );

    const loginResponse = await request.post('/api/auth/login', {
      data: { email, password },
    });
    expect(loginResponse.status()).toBe(200);

    const storageState = await request.storageState();
    const context = await browser.newContext({ baseURL, storageState });
    const page = await context.newPage();

    try {
      await page.goto('/wishlist');
      await expect(
        page.getByRole('heading', { level: 1, name: /Your wishlist/i })
      ).toBeVisible();

      await page.goto('/orders');
      await expect(
        page.getByRole('heading', { level: 1, name: /My orders/i })
      ).toBeVisible();

      await page.goto('/checkout');
      await expect(page).toHaveURL(/\/checkout/);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    } finally {
      await context.request.post('/api/auth/logout', { data: {} });
      await context.close();
    }
  });
});
