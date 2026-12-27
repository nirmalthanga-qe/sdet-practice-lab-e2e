import { browseAndFilterFlow } from './shared.js';

export const options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '2m', target: 30 },
    { duration: '2m', target: 60 },
    { duration: '2m', target: 100 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<1500'],
    business_errors: ['rate<0.05'],
  },
};

export default function () {
  browseAndFilterFlow();
}
