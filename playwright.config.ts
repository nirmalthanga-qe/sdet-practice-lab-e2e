import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env') });

const BASE_URL =
  process.env.BASE_URL ?? 'https://sdetpracticehub.nirmal-thanga.com/';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.WORKERS
    ? Number(process.env.WORKERS)
    : process.env.CI
      ? 4
      : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['allure-playwright', { resultsDir: 'allure-results' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'chromium',
      testIgnore: ['**/api/**', '**/db/**', '**/*.setup.ts'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testIgnore: [
        '**/api/**',
        '**/db/**',
        '**/a11y/**',
        '**/visual/**',
        '**/*.setup.ts',
      ],
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testIgnore: [
        '**/api/**',
        '**/db/**',
        '**/a11y/**',
        '**/visual/**',
        '**/*.setup.ts',
      ],
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'mobile-chrome',
      testIgnore: [
        '**/api/**',
        '**/db/**',
        '**/a11y/**',
        '**/visual/**',
        '**/*.setup.ts',
      ],
      use: { ...devices['Pixel 10'] },
    },
    {
      name: 'mobile-safari',
      testIgnore: [
        '**/api/**',
        '**/db/**',
        '**/a11y/**',
        '**/visual/**',
        '**/*.setup.ts',
      ],
      use: { ...devices['iPhone 17'] },
    },
    {
      name: 'api',
      testMatch: ['**/api/**/*.spec.ts', '**/db/**/*.spec.ts'],
      use: {
        baseURL: BASE_URL,
        extraHTTPHeaders: {
          Accept: 'application/json',
        },
      },
    },
  ],
});
