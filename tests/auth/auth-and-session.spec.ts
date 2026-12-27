import { test, expect } from '../../src/fixtures/testFixtures';

test.describe('Authentication & Session Flows @regression', () => {
  test('unauthenticated user navigating to /orders is redirected to /login', async ({
    page,
    authPage,
  }) => {
    await page.goto('/orders');
    await expect(page).toHaveURL(/\/login/);
    await expect(authPage.loginHeading).toBeVisible();
  });

  test('unauthenticated user navigating to /checkout is redirected to /login', async ({
    page,
    authPage,
  }) => {
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/login/);
    await expect(authPage.loginHeading).toBeVisible();
  });

  test('API login -> storageState reuse -> authenticated UI -> logout', async ({
    browser,
    baseURL,
    request,
  }) => {
    const email = process.env.TEST_USER_EMAIL;
    const password = process.env.TEST_USER_PASSWORD;

    test.skip(
      !email || !password,
      'Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env to run live authenticated E2E flow.'
    );

    // 1. Authenticate via API (faster & more stable than UI login per test)
    const loginResponse = await request.post('/api/auth/login', {
      data: { email, password },
    });
    expect(loginResponse.status()).toBe(200);

    // 2. Capture cookies/storageState and reuse in a new browser context
    const storageState = await request.storageState();
    const context = await browser.newContext({ baseURL, storageState });
    const page = await context.newPage();

    try {
      await page.goto('/orders');
      await expect(page).toHaveURL(/\/orders/);
      await expect(
        page.getByRole('heading', { level: 1, name: /My orders/i })
      ).toBeVisible();

      // 3. Logout cleanly via API so no stale sessions remain
      const logoutResponse = await context.request.post('/api/auth/logout', {
        data: {},
      });
      expect(logoutResponse.status()).toBe(204);
    } finally {
      await context.close();
    }
  });
});
