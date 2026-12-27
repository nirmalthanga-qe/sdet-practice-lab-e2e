import { test, expect } from '@playwright/test';
import Ajv from 'ajv';

const ajv = new Ajv({ allErrors: true });

const healthSchema = {
  type: 'object',
  required: ['status', 'service'],
  additionalProperties: false,
  properties: {
    status: { type: 'string', const: 'ok' },
    service: { type: 'string', minLength: 1 },
  },
};

const productsSchema = {
  type: 'object',
  required: ['products', 'total'],
  properties: {
    total: { type: 'integer', minimum: 0 },
    products: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'name', 'category', 'pricePaise', 'stock'],
        properties: {
          id: { type: 'string', minLength: 1 },
          name: { type: 'string', minLength: 1 },
          category: { type: 'string', minLength: 1 },
          pricePaise: { type: 'integer', minimum: 0 },
          stock: { type: 'integer', minimum: 0 },
        },
      },
    },
  },
};

const categoriesSchema = {
  type: 'object',
  required: ['categories'],
  properties: {
    categories: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 1 },
        },
      },
    },
  },
};

test.describe('API JSON Schema Validation (Ajv) @regression', () => {
  test('GET /api/health matches JSON schema', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);

    const validate = ajv.compile(healthSchema);
    const body = await response.json();
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true);
  });

  test('GET /api/products matches JSON schema', async ({ request }) => {
    const response = await request.get('/api/products');
    expect(response.status()).toBe(200);

    const validate = ajv.compile(productsSchema);
    const body = await response.json();
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true);
  });

  test('GET /api/categories matches JSON schema', async ({ request }) => {
    const response = await request.get('/api/categories');
    expect(response.status()).toBe(200);

    const validate = ajv.compile(categoriesSchema);
    const body = await response.json();
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true);
  });
});
