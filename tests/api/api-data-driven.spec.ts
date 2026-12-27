import { test, expect } from '@playwright/test';
import testData from '../../src/data/testData.json';

test.describe('Data-Driven API Tests @regression', () => {
  for (const item of testData.apiProductCases) {
    test(`GET /api/products/${item.id} returns ${item.expectedStatus}`, async ({
      request,
    }) => {
      const response = await request.get(`/api/products/${item.id}`);
      expect(response.status()).toBe(item.expectedStatus);

      const body = await response.json();
      if (item.expectedStatus === 200) {
        expect(body.product.name).toBe(item.expectedName);
      } else {
        expect(body.error.code).toBe(item.expectedErrorCode);
      }
    });
  }

  for (const invalid of testData.apiInvalidQueryCases) {
    test(`GET /api/products${invalid.query} returns ${invalid.expectedStatus}`, async ({
      request,
    }) => {
      const response = await request.get(`/api/products${invalid.query}`);
      expect(response.status()).toBe(invalid.expectedStatus);

      const body = await response.json();
      expect(body.error.code).toBe(invalid.expectedErrorCode);
    });
  }

  for (const endpoint of testData.protectedApiEndpoints) {
    test(`GET ${endpoint} requires auth (401)`, async ({ request }) => {
      const response = await request.get(endpoint);
      expect(response.status()).toBe(401);
    });
  }
});
