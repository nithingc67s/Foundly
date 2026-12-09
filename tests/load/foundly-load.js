import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL = __ENV.K6_BASE_URL || 'http://localhost:3000';

const readLatency = new Trend('foundly_read_latency_ms');
const writeFailureRate = new Rate('foundly_write_failures');

export const options = {
  stages: [
    { duration: '30s', target: 15 },
    { duration: '1m', target: 40 },
    { duration: '30s', target: 75 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    foundly_read_latency_ms: ['p(95)<500'],
    foundly_write_failures: ['rate<0.01'],
  },
};

export default function () {
  const healthRes = http.get(`${BASE_URL}/api/v1/health`);
  check(healthRes, { 'health 200': (r) => r.status === 200 });

  const browseRes = http.get(`${BASE_URL}/api/v1/items?page=1&limit=12`);
  readLatency.add(browseRes.timings.duration);
  check(browseRes, { 'browse 200': (r) => r.status === 200 });

  const searchRes = http.get(`${BASE_URL}/api/v1/items/search?q=wallet`);
  readLatency.add(searchRes.timings.duration);
  check(searchRes, { 'search 200': (r) => r.status === 200 });

  const analyticsRes = http.get(`${BASE_URL}/api/v1/analytics/public`);
  readLatency.add(analyticsRes.timings.duration);
  check(analyticsRes, { 'analytics 200': (r) => r.status === 200 });

  if (__ITER % 5 === 0) {
    const payload = JSON.stringify({
      itemName: `K6 Load Test Item ${__VU}-${__ITER}`,
      category: 'Other',
      description: 'Automated load test verification report submitted under controlled test.',
      location: 'Load Test Concourse',
      lostOrFoundDate: '2026-12-01',
      contactName: 'K6 Runner',
      contactDetails: `k6-${__VU}-${__ITER}@loadtest.example`,
    });
    const postRes = http.post(`${BASE_URL}/api/v1/items/lost`, payload, {
      headers: { 'Content-Type': 'application/json' },
    });
    const ok = check(postRes, { 'report created 201 or 429': (r) => r.status === 201 || r.status === 429 });
    writeFailureRate.add(!ok);
  }

  sleep(1);
}

export function handleSummary(data) {
  return {
    'tests/load/k6-summary.json': JSON.stringify(data, null, 2),
  };
}
