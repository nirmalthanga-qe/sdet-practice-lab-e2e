import { browseAndFilterFlow } from './shared.js';

export const options = {
  vus: 2,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    business_errors: ['rate<0.01'],
  },
};

export default function () {
  browseAndFilterFlow();
}
