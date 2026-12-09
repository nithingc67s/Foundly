# Testing Strategy — Foundly

## Test Pyramid

| Layer | Framework | Location | Purpose |
| :--- | :--- | :--- | :--- |
| Unit | Jest | `tests/unit/` | Zod schemas, state transitions, reference generators, AES-256-GCM encryption, magic-byte validation |
| Integration | Jest + Supertest + MongoDB | `tests/integration/` | Full REST lifecycle, privacy field stripping, duplicate claim blocking, admin auth & audit logs |
| System E2E | Playwright | `tests/system/` | Desktop & mobile browser journeys across all workflows |
| Load | k6 | `tests/load/foundly-load.js` | Progressive traffic ramp verifying p95 latency < 500 ms and error rate < 1% |

## Commands

```bash
npm run test:unit
npm run test:integration
npm test
npm run test:e2e
k6 run tests/load/foundly-load.js
```

Note: Never execute destructive k6 load tests against production environments. Target staging or local isolated clusters only.
