import { browseAndFilterFlow } from './shared.js';

export const options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '3m', target: 20 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    health_latency_ms: ['p(95)<200'],
    products_latency_ms: ['p(95)<600'],
    product_detail_latency_ms: ['p(95)<400'],
    categories_latency_ms: ['p(95)<300'],
    business_errors: ['rate<0.01'],
  },
};

export default function () {
  browseAndFilterFlow();
}
