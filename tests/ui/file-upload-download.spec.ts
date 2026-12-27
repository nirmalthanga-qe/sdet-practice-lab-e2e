import { test, expect } from '../../src/fixtures/testFixtures';
import fs from 'fs';
import path from 'path';

const sampleCsvPath = path.resolve(
  __dirname,
  '../../src/data/sample-inventory.csv'
);

test.describe('File Upload & Download (Real App Pages) @regression', () => {
  test('admin previews stock CSV upload on /admin/inventory without saving', async ({
    browser,
    baseURL,
    request,
  }) => {
    const email = process.env.ADMIN_USER_EMAIL;
    const password = process.env.ADMIN_USER_PASSWORD;

    test.skip(
      !email || !password,
      'Set ADMIN_USER_EMAIL and ADMIN_USER_PASSWORD in .env to run real CSV upload preview on /admin/inventory.'
    );

    const loginRes = await request.post('/api/auth/login', {
      data: { email, password },
    });
    expect(loginRes.status()).toBe(200);

    const storageState = await request.storageState();
    const context = await browser.newContext({ baseURL, storageState });
    const page = await context.newPage();

    try {
      await page.goto('/admin/inventory');
      await expect(
        page.getByRole('heading', { level: 1, name: /Admin inventory/i })
      ).toBeVisible({ timeout: 15_000 });

      const fileInput = page.locator('#inventory-csv-file');
      await fileInput.setInputFiles(sampleCsvPath);

      // Verify preview only — do NOT submit/save stock changes in production.
      await expect(page.locator('.inventory-csv-preview')).toContainText(
        'keyboard'
      );
      await expect(page.locator('.inventory-csv-preview')).toContainText(
        'mouse'
      );
    } finally {
      await context.request.post('/api/auth/logout', { data: {} });
      await context.close();
    }
  });

  test('customer downloads receipt TXT file from order details page', async ({
    browser,
    baseURL,
    request,
  }) => {
    const email = process.env.TEST_USER_EMAIL;
    const password = process.env.TEST_USER_PASSWORD;

    test.skip(
      !email || !password,
      'Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env to test real receipt download on /orders.'
    );

    const loginRes = await request.post('/api/auth/login', {
      data: { email, password },
    });
    expect(loginRes.status()).toBe(200);

    const ordersRes = await request.get('/api/orders');
    expect(ordersRes.status()).toBe(200);
    const { orders } = await ordersRes.json();
    test.skip(
      !orders || orders.length === 0,
      'Test account has no existing orders to download a receipt from.'
    );

    const orderId = orders[0].id as string;
    const storageState = await request.storageState();
    const context = await browser.newContext({ baseURL, storageState });
    const page = await context.newPage();

    try {
      await page.goto(`/orders/${encodeURIComponent(orderId)}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
        timeout: 15_000,
      });

      const downloadLink = page.locator('a[download^="receipt-"]');
      await expect(downloadLink).toBeVisible();

      const [download] = await Promise.all([
        page.waitForEvent('download'),
        downloadLink.click(),
      ]);

      expect(download.suggestedFilename()).toBe(`receipt-${orderId}.txt`);
      const filePath = await download.path();
      expect(filePath).not.toBeNull();

      const content = fs.readFileSync(filePath!, 'utf-8');
      expect(content).toContain(orderId);
    } finally {
      await context.request.post('/api/auth/logout', { data: {} });
      await context.close();
    }
  });
});
