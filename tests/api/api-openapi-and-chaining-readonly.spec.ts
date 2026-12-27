import { test, expect } from '@playwright/test';

test.describe('OpenAPI & Read-Only API Chaining @regression', () => {
  test('GET /api/openapi.json documents core endpoints', async ({
    request,
  }) => {
    const response = await request.get('/api/openapi.json');
    expect(response.status()).toBe(200);

    const spec = await response.json();
    expect(spec.openapi).toBeTruthy();
    expect(spec.paths['/health']).toBeDefined();
    expect(spec.paths['/products']).toBeDefined();
    expect(spec.paths['/auth/login']).toBeDefined();
    expect(spec.paths['/cart']).toBeDefined();
    expect(spec.paths['/orders']).toBeDefined();
  });

  test('chains GET /api/categories -> GET /api/products?category= -> GET /api/products/:id', async ({
    request,
  }) => {
    const catRes = await request.get('/api/categories');
    expect(catRes.status()).toBe(200);
    const { categories } = await catRes.json();
    expect(categories.length).toBeGreaterThan(0);

    const chosenCategory = categories[0].name as string;
    const prodListRes = await request.get(
      `/api/products?category=${encodeURIComponent(chosenCategory)}`
    );
    expect(prodListRes.status()).toBe(200);
    const { products } = await prodListRes.json();
    expect(products.length).toBeGreaterThan(0);

    const firstProduct = products[0] as {
      id: string;
      name: string;
      category: string;
    };
    expect(firstProduct.category).toBe(chosenCategory);

    const detailRes = await request.get(`/api/products/${firstProduct.id}`);
    expect(detailRes.status()).toBe(200);
    const detailBody = await detailRes.json();
    expect(detailBody.product.id).toBe(firstProduct.id);
    expect(detailBody.product.name).toBe(firstProduct.name);
  });
});
