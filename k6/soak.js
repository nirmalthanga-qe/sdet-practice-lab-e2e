import { browseAndFilterFlow } from './shared.js';

// Override duration quickly for dry runs: k6 run -e SOAK_DURATION=2m k6/soak.js
const SOAK_DURATION = __ENV.SOAK_DURATION || '30m';

export const options = {
  stages: [
    { duration: '2m', target: 15 },
    { duration: SOAK_DURATION, target: 15 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<600', 'p(99)<1200'],
    business_errors: ['rate<0.01'],
  },
};

export default function () {
  browseAndFilterFlow();
}
