import client from 'prom-client';
import mongoose from 'mongoose';

export const metricsRegistry = new client.Registry();

client.collectDefaultMetrics({
  register: metricsRegistry,
  prefix: 'foundly_',
});

export const httpRequestsTotal = new client.Counter({
  name: 'foundly_http_requests_total',
  help: 'Total HTTP requests handled by Foundly API',
  labelNames: ['method', 'route', 'status_code'],
  registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new client.Histogram({
  name: 'foundly_http_request_duration_seconds',
  help: 'HTTP request latency in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegistry],
});

export const dbConnectionStateGauge = new client.Gauge({
  name: 'foundly_mongodb_connection_state',
  help: 'Current MongoDB connection state (1 = connected)',
  registers: [metricsRegistry],
  collect() {
    this.set(mongoose.connection.readyState === 1 ? 1 : 0);
  },
});

export const reportSubmissionsCounter = new client.Counter({
  name: 'foundly_report_submissions_total',
  help: 'Total lost and found reports submitted',
  labelNames: ['report_type', 'category'],
  registers: [metricsRegistry],
});

export const claimSubmissionsCounter = new client.Counter({
  name: 'foundly_claim_submissions_total',
  help: 'Total ownership claims submitted',
  labelNames: ['status'],
  registers: [metricsRegistry],
});
