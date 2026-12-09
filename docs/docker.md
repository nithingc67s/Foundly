# Docker & Local Integration — Foundly

## Images

- `client/Dockerfile`: Multi-stage Node 22 build serving static Vite assets on non-root Nginx (`:8080`).
- `server/Dockerfile`: Production-only Express modular monolith running as non-root `node` user (`:5000`).
- `worker/Dockerfile`: Scheduled cron worker with distributed MongoDB lease locks and health endpoint (`:8081`).

## Build & Scan Commands

```bash
DOCKER_BUILDKIT=1 docker build -f client/Dockerfile -t foundly-frontend:local .
DOCKER_BUILDKIT=1 docker build -f server/Dockerfile -t foundly-backend:local .
DOCKER_BUILDKIT=1 docker build -f worker/Dockerfile -t foundly-worker:local .
docker compose up --build
```

## Security Practices

- `.dockerignore` prevents `.env` files, `node_modules`, and `.mongodb-data` from entering build contexts.
- Images run as non-root UIDs (`101` for Nginx, `1000` for Node).
- CI scans every image with Trivy and generates CycloneDX SBOMs (`docker-build.yml`).
