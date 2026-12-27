import { test, expect } from '../../src/fixtures/testFixtures';
import crypto from 'node:crypto';
import { createMockUser } from '../../src/utils/testDataFactory';

test.describe('Database Validation — Read-Only @regression', () => {
  test.beforeEach(({ dbPool }) => {
    test.skip(
      dbPool === null,
      'DATABASE_URL is not configured — skipping direct PostgreSQL validation.'
    );
  });

  test('Product table matches GET /api/products count and pricing', async ({
    dbPool,
    request,
  }) => {
    const response = await request.get('/api/products');
    expect(response.status()).toBe(200);
    const apiBody = await response.json();

    const dbResult = await dbPool!.query<{
      id: string;
      pricePaise: number;
      stock: number;
    }>('SELECT id, "pricePaise", stock FROM "Product" ORDER BY id ASC');

    expect(dbResult.rows).toHaveLength(apiBody.total);

    const apiById = new Map<string, { pricePaise: number; stock: number }>(
      apiBody.products.map(
        (p: { id: string; pricePaise: number; stock: number }) => [
          p.id,
          { pricePaise: p.pricePaise, stock: p.stock },
        ]
      )
    );

    for (const row of dbResult.rows) {
      const apiProduct = apiById.get(row.id);
      expect(
        apiProduct,
        `Missing product ${row.id} in API response`
      ).toBeDefined();
      expect(row.pricePaise).toBe(apiProduct!.pricePaise);
      expect(row.stock).toBe(apiProduct!.stock);
    }
  });

  test('Category table matches GET /api/categories', async ({
    dbPool,
    request,
  }) => {
    const response = await request.get('/api/categories');
    expect(response.status()).toBe(200);
    const apiBody = await response.json();
    const apiNames = apiBody.categories.map((c: { name: string }) => c.name);

    const dbResult = await dbPool!.query<{ name: string }>(
      'SELECT name FROM "Category" ORDER BY name ASC'
    );
    const dbNames = dbResult.rows.map((row) => row.name);

    expect(dbNames).toEqual(apiNames);
  });

  test('Product and OrderItem tables satisfy pricing and stock integrity constraints', async ({
    dbPool,
  }) => {
    const invalidProducts = await dbPool!.query<{ id: string }>(
      'SELECT id FROM "Product" WHERE "pricePaise" < 0 OR stock < 0'
    );
    expect(invalidProducts.rows).toHaveLength(0);

    const invalidLineTotals = await dbPool!.query<{ id: string }>(
      'SELECT id FROM "OrderItem" WHERE "lineTotalPaise" != ("unitPricePaise" * quantity)'
    );
    expect(invalidLineTotals.rows).toHaveLength(0);
  });
});

test.describe('Database Validation — Deep API-to-DB Lifecycle @regression', () => {
  test.beforeEach(({ dbPool }) => {
    test.skip(
      dbPool === null || process.env.ALLOW_API_MUTATIONS !== 'true',
      'Set DATABASE_URL and ALLOW_API_MUTATIONS=true (local/staging) to run deep transactional DB validation.'
    );
  });

  test('validates User, Session, CartItem, Wishlist, Order, OrderItem, and stock restoration in Postgres', async ({
    dbPool,
    request,
  }) => {
    const mockUser = createMockUser();
    let userId = '';
    let orderId = '';
    const checkoutId = crypto.randomUUID();

    try {
      // 1. Register user -> verify lowercased email & Argon2 password hash
      const regRes = await request.post('/api/auth/register', {
        data: {
          fullName: mockUser.fullName,
          email: mockUser.email.toUpperCase(),
          password: mockUser.password,
        },
      });
      expect(regRes.status()).toBe(201);
      const regBody = await regRes.json();
      userId = regBody.user.id;

      const userRow = await dbPool!.query<{
        email: string;
        passwordHash: string;
      }>('SELECT email, "passwordHash" FROM "User" WHERE id = $1', [userId]);
      expect(userRow.rows).toHaveLength(1);
      expect(userRow.rows[0].email).toBe(mockUser.email.toLowerCase());
      expect(userRow.rows[0].passwordHash).not.toBe(mockUser.password);
      expect(userRow.rows[0].passwordHash).toMatch(/^\$argon2/);

      // 2. Login -> verify Session row created with future expiresAt
      const loginRes = await request.post('/api/auth/login', {
        data: { email: mockUser.email, password: mockUser.password },
      });
      expect(loginRes.status()).toBe(200);

      const sessionRows = await dbPool!.query<{ expiresAt: Date }>(
        'SELECT "expiresAt" FROM "Session" WHERE "userId" = $1',
        [userId]
      );
      expect(sessionRows.rows).toHaveLength(1);
      expect(sessionRows.rows[0].expiresAt.getTime()).toBeGreaterThan(
        Date.now()
      );

      // 3. Pick an in-stock product and record starting stock
      const productRow = await dbPool!.query<{
        id: string;
        pricePaise: number;
        stock: number;
      }>(
        'SELECT id, "pricePaise", stock FROM "Product" WHERE stock >= 2 ORDER BY "displayOrder" ASC LIMIT 1'
      );
      expect(productRow.rows).toHaveLength(1);
      const {
        id: productId,
        pricePaise,
        stock: initialStock,
      } = productRow.rows[0];

      // 4. Add/update CartItem via API -> verify persisted in DB -> clear
      const putCart = await request.put(`/api/cart/items/${productId}`, {
        data: { quantity: 2 },
      });
      expect(putCart.status()).toBe(200);

      const cartRows = await dbPool!.query<{
        productId: string;
        quantity: number;
      }>('SELECT "productId", quantity FROM "CartItem" WHERE "userId" = $1', [
        userId,
      ]);
      expect(cartRows.rows).toEqual([{ productId, quantity: 2 }]);

      await request.delete('/api/cart');
      const clearedCart = await dbPool!.query(
        'SELECT id FROM "CartItem" WHERE "userId" = $1',
        [userId]
      );
      expect(clearedCart.rows).toHaveLength(0);

      // 5. Wishlist add/remove -> verify Wishlist version & WishlistItem row
      const addWish = await request.put(`/api/wishlist/items/${productId}`, {
        data: { expectedVersion: 0 },
      });
      expect(addWish.status()).toBe(200);

      const wishRow = await dbPool!.query<{ version: number }>(
        'SELECT version FROM "Wishlist" WHERE "userId" = $1',
        [userId]
      );
      expect(wishRow.rows[0].version).toBeGreaterThanOrEqual(1);

      const wishItemRows = await dbPool!.query<{ productId: string }>(
        'SELECT "productId" FROM "WishlistItem" WHERE "userId" = $1',
        [userId]
      );
      expect(wishItemRows.rows).toEqual([{ productId }]);

      await request.delete(`/api/wishlist/items/${productId}`, {
        data: { expectedVersion: wishRow.rows[0].version },
      });
      const wishItemAfterDel = await dbPool!.query(
        'SELECT "productId" FROM "WishlistItem" WHERE "userId" = $1',
        [userId]
      );
      expect(wishItemAfterDel.rows).toHaveLength(0);

      // 6. Place order -> verify Order, OrderItem, and stock decrement
      const orderRes = await request.post('/api/orders', {
        data: {
          checkoutId,
          paymentMethod: 'simulated',
          delivery: {
            fullName: mockUser.fullName,
            email: mockUser.email,
            address: '123 DB Check Lane',
            city: 'Bengaluru',
            postalCode: '560001',
          },
          items: [{ productId, quantity: 1, unitPricePaise: pricePaise }],
        },
      });
      expect(orderRes.status()).toBe(201);
      orderId = (await orderRes.json()).order.id;

      const orderDb = await dbPool!.query<{
        status: string;
        subtotalPaise: number;
        totalPaise: number;
        cancelledAt: Date | null;
      }>(
        'SELECT status, "subtotalPaise", "totalPaise", "cancelledAt" FROM "Order" WHERE id = $1',
        [orderId]
      );
      expect(orderDb.rows[0].status).toBe('CONFIRMED');
      expect(orderDb.rows[0].subtotalPaise).toBe(pricePaise);
      expect(orderDb.rows[0].totalPaise).toBe(pricePaise);
      expect(orderDb.rows[0].cancelledAt).toBeNull();

      const itemDb = await dbPool!.query<{
        productId: string;
        quantity: number;
        lineTotalPaise: number;
      }>(
        'SELECT "productId", quantity, "lineTotalPaise" FROM "OrderItem" WHERE "orderId" = $1',
        [orderId]
      );
      expect(itemDb.rows).toEqual([
        { productId, quantity: 1, lineTotalPaise: pricePaise },
      ]);

      const stockAfterOrder = await dbPool!.query<{ stock: number }>(
        'SELECT stock FROM "Product" WHERE id = $1',
        [productId]
      );
      expect(stockAfterOrder.rows[0].stock).toBe(initialStock - 1);

      // 7. Cancel order -> verify CANCELLED status, cancelledAt, & stock restored
      const cancelRes = await request.post(`/api/orders/${orderId}/cancel`, {
        data: {},
      });
      expect(cancelRes.status()).toBe(200);

      const cancelledDb = await dbPool!.query<{
        status: string;
        cancelledAt: Date | null;
      }>('SELECT status, "cancelledAt" FROM "Order" WHERE id = $1', [orderId]);
      expect(cancelledDb.rows[0].status).toBe('CANCELLED');
      expect(cancelledDb.rows[0].cancelledAt).not.toBeNull();

      const stockAfterCancel = await dbPool!.query<{ stock: number }>(
        'SELECT stock FROM "Product" WHERE id = $1',
        [productId]
      );
      expect(stockAfterCancel.rows[0].stock).toBe(initialStock);

      // 8. Logout -> verify Session deleted from DB
      const logoutRes = await request.post('/api/auth/logout', { data: {} });
      expect(logoutRes.status()).toBe(204);

      const sessionAfterLogout = await dbPool!.query(
        'SELECT id FROM "Session" WHERE "userId" = $1',
        [userId]
      );
      expect(sessionAfterLogout.rows).toHaveLength(0);
    } finally {
      if (orderId) {
        await dbPool!.query('DELETE FROM "Order" WHERE id = $1', [orderId]);
      }
      if (userId) {
        await dbPool!.query('DELETE FROM "User" WHERE id = $1', [userId]);
      }
    }
  });
});
