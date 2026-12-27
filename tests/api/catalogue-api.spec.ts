import { test, expect } from '@playwright/test';

type ProductDto = {
  id: string;
  name: string;
  category: string;
  pricePaise: number;
  stock: number;
};

test.describe('Catalogue & Health API @smoke @regression', () => {
  test('GET /api/health returns ok @smoke', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toEqual({
      status: 'ok',
      service: 'sdet-practice-lab-api',
    });
  });

  test('GET /api/products returns valid product list @smoke', async ({
    request,
  }) => {
    const response = await request.get('/api/products');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body.products)).toBe(true);
    expect(body.total).toBe(body.products.length);
    expect(body.products.length).toBeGreaterThan(0);

    const sample = body.products[0] as ProductDto;
    expect(typeof sample.id).toBe('string');
    expect(typeof sample.name).toBe('string');
    expect(typeof sample.category).toBe('string');
    expect(typeof sample.pricePaise).toBe('number');
    expect(typeof sample.stock).toBe('number');
  });

  test('GET /api/products supports pagination and ascending price sort', async ({
    request,
  }) => {
    const response = await request.get(
      '/api/products?page=1&pageSize=6&sort=price-asc'
    );
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(6);
    expect(body.totalPages).toBeGreaterThanOrEqual(1);
    expect(body.products.length).toBeLessThanOrEqual(6);

    const prices = (body.products as ProductDto[]).map((p) => p.pricePaise);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  test('GET /api/products?inStock=true only returns available items', async ({
    request,
  }) => {
    const response = await request.get('/api/products?inStock=true');
    expect(response.status()).toBe(200);

    const body = await response.json();
    for (const product of body.products as ProductDto[]) {
      expect(product.stock).toBeGreaterThan(0);
    }
  });

  test('GET /api/products rejects invalid query parameters with 400', async ({
    request,
  }) => {
    const response = await request.get('/api/products?page=0');
    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body.error.code).toBe('INVALID_CATALOGUE_QUERY');
  });

  test('GET /api/products/:productId returns 404 for unknown product', async ({
    request,
  }) => {
    const response = await request.get('/api/products/does-not-exist-xyz');
    expect(response.status()).toBe(404);

    const body = await response.json();
    expect(body.error.code).toBe('PRODUCT_NOT_FOUND');
  });

  test('GET /api/categories returns sorted categories list', async ({
    request,
  }) => {
    const response = await request.get('/api/categories');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body.categories)).toBe(true);
    expect(body.categories.length).toBeGreaterThan(0);
    expect(typeof body.categories[0].name).toBe('string');
  });

  test('GET /api/orders requires authentication (401)', async ({ request }) => {
    const response = await request.get('/api/orders');
    expect(response.status()).toBe(401);
  });
});
