# CI/CD Pipeline — Foundly

## GitHub Actions Workflows (`.github/workflows/`)

1. **`pr-validation.yml`**: Runs on pull requests to `main`/`develop` — installs dependencies, runs ESLint, unit tests, integration tests, Vite production build, and `npm audit --audit-level=high`. Never deploys from pull requests.
2. **`docker-build.yml`**: Runs on pushes to `main` — authenticates to AWS via GitHub OIDC (`AWS_DEPLOY_ROLE_ARN`, zero static AWS keys), builds `client`, `server`, and `worker` images tagged by `github.sha`, scans with Trivy (`CRITICAL,HIGH`), generates CycloneDX SBOMs, and pushes to Amazon ECR.
3. **`eks-deploy.yml`**: Manual `workflow_dispatch` protected by GitHub `production` environment approval gates — validates Kustomize manifests, rolls out new SHA-tagged images to EKS, verifies rollout health, executes `/api/v1/health` smoke tests, and automatically runs `kubectl rollout undo` if verification fails.
