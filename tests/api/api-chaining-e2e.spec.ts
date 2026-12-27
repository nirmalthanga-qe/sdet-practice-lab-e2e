import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import * as allure from 'allure-js-commons';
import { createMockUser } from '../../src/utils/testDataFactory';

test.describe('Full API Chaining E2E Lifecycle @api-chain @regression', () => {
  test.beforeEach(() => {
    test.skip(
      process.env.ALLOW_API_MUTATIONS !== 'true',
      'Set ALLOW_API_MUTATIONS=true (e.g., against local Docker or staging) to run mutating API chaining tests (register -> login -> cart -> wishlist -> order -> cancel -> logout).'
    );
  });

  test('chains register -> login -> me -> products -> cart -> wishlist -> order -> idempotent replay -> cancel -> logout', async ({
    request,
  }) => {
    await allure.epic('API Chaining');
    await allure.feature('Full Customer Order Lifecycle');
    await allure.severity('critical');

    const mockUser = createMockUser();
    let productId = '';
    let unitPricePaise = 0;
    let orderId = '';
    const checkoutId = crypto.randomUUID();

    await test.step('1. Register a new user (POST /api/auth/register)', async () => {
      const res = await request.post('/api/auth/register', {
        data: {
          fullName: mockUser.fullName,
          email: mockUser.email,
          password: mockUser.password,
        },
      });
      expect(res.status()).toBe(201);
      const body = await res.json();
      expect(body.user.email).toBe(mockUser.email.toLowerCase());
    });

    await test.step('2. Duplicate registration returns 409', async () => {
      const res = await request.post('/api/auth/register', {
        data: {
          fullName: mockUser.fullName,
          email: mockUser.email,
          password: mockUser.password,
        },
      });
      expect(res.status()).toBe(409);
      const body = await res.json();
      expect(body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
    });

    await test.step('3. Login & verify /api/auth/me', async () => {
      const loginRes = await request.post('/api/auth/login', {
        data: {
          email: mockUser.email,
          password: mockUser.password,
        },
      });
      expect(loginRes.status()).toBe(200);

      const meRes = await request.get('/api/auth/me');
      expect(meRes.status()).toBe(200);
      const meBody = await meRes.json();
      expect(meBody.user.email).toBe(mockUser.email.toLowerCase());
    });

    await test.step('4. Fetch an in-stock product dynamically', async () => {
      const prodRes = await request.get('/api/products?inStock=true');
      expect(prodRes.status()).toBe(200);
      const prodBody = await prodRes.json();
      const picked = prodBody.products.find(
        (p: { stock: number }) => p.stock >= 2
      );
      expect(picked).toBeDefined();
      productId = picked.id;
      unitPricePaise = picked.pricePaise;
    });

    await test.step('5. Add product to cart, update qty, and verify GET /api/cart', async () => {
      const addRes = await request.put(`/api/cart/items/${productId}`, {
        data: { quantity: 1 },
      });
      expect(addRes.status()).toBe(200);

      const updateRes = await request.put(`/api/cart/items/${productId}`, {
        data: { quantity: 2 },
      });
      expect(updateRes.status()).toBe(200);

      const getCartRes = await request.get('/api/cart');
      expect(getCartRes.status()).toBe(200);
      const cartBody = await getCartRes.json();
      expect(cartBody.items).toEqual([{ productId, quantity: 2 }]);
    });

    await test.step('6. Add & remove item from wishlist with optimistic version', async () => {
      const getWishRes = await request.get('/api/wishlist');
      expect(getWishRes.status()).toBe(200);
      const wishBody = await getWishRes.json();
      const version = wishBody.version ?? 0;

      const addWishRes = await request.put(`/api/wishlist/items/${productId}`, {
        data: { expectedVersion: version },
      });
      expect(addWishRes.status()).toBe(200);
      const addedBody = await addWishRes.json();
      const nextVersion = addedBody.version ?? version + 1;

      const delWishRes = await request.delete(
        `/api/wishlist/items/${productId}`,
        {
          data: { expectedVersion: nextVersion },
        }
      );
      expect(delWishRes.status()).toBe(200);
    });

    await test.step('7. Place simulated order & verify idempotency replay', async () => {
      const orderPayload = {
        checkoutId,
        paymentMethod: 'simulated',
        delivery: {
          fullName: mockUser.fullName,
          email: mockUser.email,
          address: '123 Practice Street',
          city: 'Bengaluru',
          postalCode: '560001',
        },
        items: [{ productId, quantity: 1, unitPricePaise }],
      };

      const createRes = await request.post('/api/orders', {
        data: orderPayload,
      });
      expect(createRes.status()).toBe(201);
      const createBody = await createRes.json();
      orderId = createBody.order.id;
      expect(orderId).toBeTruthy();

      // Replaying the same checkoutId returns 200 with the exact same order ID
      const replayRes = await request.post('/api/orders', {
        data: orderPayload,
      });
      expect(replayRes.status()).toBe(200);
      const replayBody = await replayRes.json();
      expect(replayBody.order.id).toBe(orderId);
    });

    await test.step('8. Verify GET /api/orders & GET /api/orders/:orderId', async () => {
      const listRes = await request.get('/api/orders');
      expect(listRes.status()).toBe(200);
      const listBody = await listRes.json();
      const found = listBody.orders.some(
        (o: { id: string }) => o.id === orderId
      );
      expect(found).toBe(true);

      const detailRes = await request.get(`/api/orders/${orderId}`);
      expect(detailRes.status()).toBe(200);
    });

    await test.step('9. Cancel order to restore stock', async () => {
      const cancelRes = await request.post(`/api/orders/${orderId}/cancel`, {
        data: {},
      });
      expect(cancelRes.status()).toBe(200);
    });

    await test.step('10. Clear cart & logout (verify session invalidated)', async () => {
      await request.delete('/api/cart');

      const logoutRes = await request.post('/api/auth/logout', { data: {} });
      expect(logoutRes.status()).toBe(204);

      const afterLogoutMe = await request.get('/api/auth/me');
      expect(afterLogoutMe.status()).toBe(401);
    });
  });
});
