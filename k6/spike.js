import { browseAndFilterFlow } from './shared.js';

export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '15s', target: 80 }, // sudden burst
    { duration: '1m', target: 80 },
    { duration: '15s', target: 5 }, // recovery
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
  },
};

export default function () {
  browseAndFilterFlow();
}
