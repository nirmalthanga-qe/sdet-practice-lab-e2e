import { test, expect } from '../../src/fixtures/testFixtures';
import * as allure from 'allure-js-commons';

test.describe('Network Mocking & Fault Injection @regression', () => {
  test('shows error alert and retry button when /api/products returns 503', async ({
    page,
  }) => {
    await allure.epic('Resilience');
    await allure.feature('Error Handling');
    await allure.severity('critical');

    await test.step('Mock /api/products with HTTP 503', async () => {
      await page.route('**/api/products*', async (route) => {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({
            error: {
              code: 'CATALOGUE_UNAVAILABLE',
              message:
                'Products are temporarily unavailable. Please try again.',
            },
          }),
        });
      });
    });

    await test.step('Navigate to /shop and verify graceful error UI', async () => {
      await page.goto('/shop');
      await expect(page.getByRole('alert').first()).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Try again' })
      ).toBeVisible();
    });
  });

  test('handles offline / aborted network request gracefully', async ({
    page,
  }) => {
    await allure.epic('Resilience');
    await allure.feature('Offline Handling');
    await allure.severity('normal');

    await page.route('**/api/products*', async (route) => {
      await route.abort('failed');
    });

    await page.goto('/shop');
    await expect(page.getByRole('alert').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  test('shows loading status on slow /api/products response', async ({
    page,
  }) => {
    await allure.epic('Resilience');
    await allure.feature('Loading States');
    await allure.severity('normal');

    await page.route('**/api/products*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.continue();
    });

    await page.goto('/shop');
    await expect(
      page.locator('.product-count[role="status"]').first()
    ).toContainText(/Loading products/i);
    await expect(
      page.locator('.product-count[role="status"]').first()
    ).toContainText(/products? found/i, { timeout: 15_000 });
  });
});
