import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const authFile = path.resolve(__dirname, '../.auth/user.json');

setup('authenticate and save storageState', async ({ request }) => {
  fs.mkdirSync(path.dirname(authFile), { recursive: true });

  const email = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;

  if (!email || !password) {
    // Write an empty storageState so dependent projects never fail on ENOENT
    // when credentials are omitted (e.g., safe public smoke runs).
    fs.writeFileSync(
      authFile,
      JSON.stringify({ cookies: [], origins: [] }, null, 2)
    );
    setup.skip(
      true,
      'Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env to generate an authenticated storageState.'
    );
    return;
  }

  const response = await request.post('/api/auth/login', {
    data: { email, password },
  });
  expect(response.status()).toBe(200);

  await request.storageState({ path: authFile });
});
