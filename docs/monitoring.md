# Monitoring & Observability — Foundly

## Telemetry & Metrics

- **Structured JSON Logs**: Winston outputs JSON logs with `X-Request-Id` correlation in production for ingestion into AWS CloudWatch Logs via OpenTelemetry Collector (`monitoring/otel-collector.yaml`).
- **Prometheus Metrics (`/api/v1/metrics`)**: Protected by `METRICS_AUTH_TOKEN` in production. Tracks `foundly_http_requests_total`, `foundly_http_request_duration_seconds`, `foundly_mongodb_connection_state`, `foundly_report_submissions_total`, `foundly_claim_submissions_total`, and Node.js runtime metrics.
- **Grafana Dashboard**: Import `monitoring/grafana/foundly-dashboard.json` for request rate, p95 latency, MongoDB connectivity, and container CPU panels.
- **Alert Rules**: `monitoring/prometheus/alerts.yml` defines alerts for >5% 5xx error rates, MongoDB disconnection, p95 latency > 500ms, and repeated Kubernetes pod restarts.
