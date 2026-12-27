import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Always default to localhost so performance tests are never aimed at production by accident.
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export const healthLatency = new Trend('health_latency_ms', true);
export const productsLatency = new Trend('products_latency_ms', true);
export const productDetailLatency = new Trend(
  'product_detail_latency_ms',
  true
);
export const categoriesLatency = new Trend('categories_latency_ms', true);
export const businessErrors = new Rate('business_errors');
export const flowIterations = new Counter('flow_iterations');

const productIds = [
  'keyboard',
  'headphones',
  'mouse',
  'monitor',
  'microphone',
  'earbuds',
];

export function browseAndFilterFlow() {
  const health = http.get(`${BASE_URL}/api/health`, {
    tags: { name: 'GET /api/health' },
  });
  healthLatency.add(health.timings.duration);
  const healthOk = check(health, {
    'health status 200': (r) => r.status === 200,
    'health ok': (r) => r.json('status') === 'ok',
  });
  businessErrors.add(!healthOk);

  const categories = http.get(`${BASE_URL}/api/categories`, {
    tags: { name: 'GET /api/categories' },
  });
  categoriesLatency.add(categories.timings.duration);
  const categoriesOk = check(categories, {
    'categories status 200': (r) => r.status === 200,
    'categories non-empty': (r) => (r.json('categories') || []).length > 0,
  });
  businessErrors.add(!categoriesOk);

  const roll = Math.random();
  const query =
    roll < 0.4
      ? '?page=1&pageSize=6&sort=price-asc'
      : roll < 0.7
        ? '?q=Orbit&inStock=true'
        : '?page=1&pageSize=6&sort=price-desc';

  const products = http.get(`${BASE_URL}/api/products${query}`, {
    tags: { name: 'GET /api/products' },
  });
  productsLatency.add(products.timings.duration);
  const productsOk = check(products, {
    'products status 200': (r) => r.status === 200,
    'products array present': (r) => Array.isArray(r.json('products')),
  });
  businessErrors.add(!productsOk);

  const randomId = productIds[Math.floor(Math.random() * productIds.length)];
  const detail = http.get(`${BASE_URL}/api/products/${randomId}`, {
    tags: { name: 'GET /api/products/:id' },
  });
  productDetailLatency.add(detail.timings.duration);
  const detailOk = check(detail, {
    'product detail status 200': (r) => r.status === 200,
  });
  businessErrors.add(!detailOk);

  flowIterations.add(1);
  sleep(1);
}
