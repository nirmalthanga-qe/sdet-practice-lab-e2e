import { test, expect } from '../../src/fixtures/testFixtures';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

const publicPages = [
  { name: 'Home', path: '/' },
  { name: 'Shop', path: '/shop' },
  { name: 'Product Details', path: '/shop/keyboard' },
  { name: 'Cart', path: '/cart' },
  { name: 'Login', path: '/login' },
  { name: 'Register', path: '/register' },
  { name: 'Signed Out', path: '/signed-out' },
  { name: '404 Not Found', path: '/page-does-not-exist' },
  { name: 'Delivery Guide', path: '/delivery-help.html' },
];

const authenticatedPages = [
  { name: 'Checkout', path: '/checkout' },
  { name: 'Orders', path: '/orders' },
  { name: 'Wishlist', path: '/wishlist' },
];

const adminPages = [
  { name: 'Admin Inventory', path: '/admin/inventory' },
  { name: 'Admin Users', path: '/admin/users' },
  { name: 'Admin Discounts', path: '/admin/discounts' },
];

async function assertNoBlockingA11yViolations(
  page: Page,
  targetPath: string
): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  );

  expect(
    blocking,
    `Found blocking a11y violations on ${targetPath}:\n` +
      blocking
        .map(
          (v) =>
            `- [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`
        )
        .join('\n')
  ).toEqual([]);
}

test.describe('Accessibility — Public Pages (axe-core WCAG 2.1 AA) @regression', () => {
  for (const target of publicPages) {
    test(`${target.name} (${target.path}) has no critical or serious violations`, async ({
      page,
    }) => {
      await page.goto(target.path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
        timeout: 15_000,
      });
      await assertNoBlockingA11yViolations(page, target.path);
    });
  }
});

test.describe('Accessibility — Authenticated Customer Pages @regression', () => {
  for (const target of authenticatedPages) {
    test(`${target.name} (${target.path}) has no critical or serious violations`, async ({
      browser,
      baseURL,
      request,
    }) => {
      const email = process.env.TEST_USER_EMAIL;
      const password = process.env.TEST_USER_PASSWORD;

      test.skip(
        !email || !password,
        'Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env to audit authenticated customer pages.'
      );

      const loginResponse = await request.post('/api/auth/login', {
        data: { email, password },
      });
      expect(loginResponse.status()).toBe(200);

      const storageState = await request.storageState();
      const context = await browser.newContext({ baseURL, storageState });
      const page = await context.newPage();

      try {
        await page.goto(target.path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
          timeout: 15_000,
        });
        await assertNoBlockingA11yViolations(page, target.path);
      } finally {
        await context.request.post('/api/auth/logout', { data: {} });
        await context.close();
      }
    });
  }
});

test.describe('Accessibility — Admin Pages @regression', () => {
  for (const target of adminPages) {
    test(`${target.name} (${target.path}) has no critical or serious violations`, async ({
      browser,
      baseURL,
      request,
    }) => {
      const email = process.env.ADMIN_USER_EMAIL;
      const password = process.env.ADMIN_USER_PASSWORD;

      test.skip(
        !email || !password,
        'Set ADMIN_USER_EMAIL and ADMIN_USER_PASSWORD in .env to audit admin pages.'
      );

      const loginResponse = await request.post('/api/auth/login', {
        data: { email, password },
      });
      expect(loginResponse.status()).toBe(200);

      const storageState = await request.storageState();
      const context = await browser.newContext({ baseURL, storageState });
      const page = await context.newPage();

      try {
        await page.goto(target.path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
          timeout: 15_000,
        });
        await assertNoBlockingA11yViolations(page, target.path);
      } finally {
        await context.request.post('/api/auth/logout', { data: {} });
        await context.close();
      }
    });
  }
});
