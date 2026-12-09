# Foundly — Public Lost & Found Platform

**Tagline:** *Lost something? Let's find it.*

Foundly is a production-oriented, cloud-native public lost & found platform built on the MERN stack (**MongoDB, Express.js, React.js, Node.js**) in pure JavaScript (`.js` / `.jsx`). Anyone can report lost belongings, publish found items, search active community listings, and initiate privacy-conscious ownership claims without creating an account.

## Key Features

- **Zero-Account Public Workflows**: Submit lost or found reports immediately and receive a unique `itemReference` (`FND-YYYY-XXXXXX`) plus a one-time private `trackingToken` (`FNDSEC-...`).
- **Privacy-Preserving Claim Verification**: Contact details and secret identifying characteristics are encrypted at rest with AES-256-GCM and never exposed through public APIs.
- **Public & Secret-Authenticated Report Tracking**: Read-only milestone tracking via `GET /api/v1/tracking/:reference` and private finder/reporter claim review via `POST /api/v1/tracking/verify`.
- **Validated State Machine**: Enforces strict transitions across `LOST`, `FOUND`, `CLAIM_PENDING`, `CLAIM_APPROVED`, `RETURNED`, and `ARCHIVED`.
- **Protected Moderation Console**: Separate administrative interface supporting enterprise OIDC or scrypt-hashed server passcodes, claim moderation, spam flagging, category management, and persistent `AuditLogs`.
- **Distributed-Lock Background Worker**: Automatically archives stale reports and cleans up orphaned uploads safely across multiple Kubernetes replicas.
- **Cloud-Native Deployment**: Multi-stage non-root Docker images, Kustomize EKS manifests, Terraform AWS infrastructure (VPC, EKS, ECR, S3, IRSA), GitHub Actions OIDC CI/CD, and Prometheus/Grafana/OpenTelemetry observability.

## Architecture Overview

Foundly uses a **Modular Monolith** backend (`server/src/modules/*`) paired with a React + Vite + Tailwind CSS SPA (`client/src/`) and a dedicated background worker (`worker/src/worker.js`). See [`docs/architecture.md`](docs/architecture.md).

## Prerequisites

- Node.js 22+
- npm 10+
- Optional for containers & cluster deployment: Docker BuildKit, Docker Compose, kubectl, Kustomize, Terraform, AWS CLI, k6, Playwright

## Local Installation & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Leave `MONGODB_URI` empty in local development to use the automatic embedded MongoDB runtime, or point it to your MongoDB Atlas cluster.
3. **Start the full-stack server (port 3000)**:
   ```bash
   npm run dev
   ```
4. **Open in browser**:
   - Application: `http://localhost:3000`
   - OpenAPI / Swagger UI: `http://localhost:3000/api/v1/docs`
   - Health Check: `http://localhost:3000/api/v1/health`

## Testing

```bash
npm run lint              # ESLint across client, server, worker, tests
npm run test:unit         # Jest unit tests
npm run test:integration  # Jest + Supertest + MongoDB integration tests
npm test                  # All Jest unit + integration suites
npm run test:e2e          # Playwright end-to-end system tests (requires running app + browser)
k6 run tests/load/foundly-load.js
```

## Docker, Kubernetes & AWS EKS

- Local multi-container stack: `docker compose up --build` (see [`docs/docker.md`](docs/docker.md))
- Kubernetes manifests: `k8s/base` and `k8s/overlays/{dev,staging,production}` (see [`docs/kubernetes.md`](docs/kubernetes.md))
- Terraform & AWS EKS guide (including paid resource cost notes): [`docs/aws-eks-deployment.md`](docs/aws-eks-deployment.md)

## Documentation Index

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/database-design.md`](docs/database-design.md)
- [`docs/api-documentation.md`](docs/api-documentation.md)
- [`docs/security.md`](docs/security.md)
- [`docs/testing.md`](docs/testing.md)
- [`docs/docker.md`](docs/docker.md)
- [`docs/kubernetes.md`](docs/kubernetes.md)
- [`docs/aws-eks-deployment.md`](docs/aws-eks-deployment.md)
- [`docs/monitoring.md`](docs/monitoring.md)
- [`docs/ci-cd.md`](docs/ci-cd.md)
