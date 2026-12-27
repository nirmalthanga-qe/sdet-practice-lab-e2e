import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { Pool } from 'pg';
import { HomePage } from '../pages/HomePage';
import { ShopPage } from '../pages/ShopPage';
import { ProductDetailsPage } from '../pages/ProductDetailsPage';
import { AuthPage } from '../pages/AuthPage';
import { createDbPool } from '../db/client';

type CustomFixtures = {
  homePage: HomePage;
  shopPage: ShopPage;
  productDetailsPage: ProductDetailsPage;
  authPage: AuthPage;
  makeAxeBuilder: () => AxeBuilder;
  dbPool: Pool | null;
};

export const test = base.extend<CustomFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  shopPage: async ({ page }, use) => {
    await use(new ShopPage(page));
  },
  productDetailsPage: async ({ page }, use) => {
    await use(new ProductDetailsPage(page));
  },
  authPage: async ({ page }, use) => {
    await use(new AuthPage(page));
  },
  makeAxeBuilder: async ({ page }, use) => {
    await use(() =>
      new AxeBuilder({ page }).withTags([
        'wcag2a',
        'wcag2aa',
        'wcag21a',
        'wcag21aa',
      ])
    );
  },
  dbPool: async ({}, use) => {
    const pool = createDbPool();
    await use(pool);
    if (pool) {
      await pool.end();
    }
  },
});

export { expect };
