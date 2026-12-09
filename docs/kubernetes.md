# Kubernetes Deployment (Amazon EKS) — Foundly

## Namespace & Workloads

All manifests reside under `k8s/base` with Kustomize overlays in `k8s/overlays/{dev,staging,production}` targeting namespace `foundly`:

- `foundly-frontend`: 2–3 Nginx replicas + ClusterIP Service + HPA (`foundly-frontend-hpa`) + PDB.
- `foundly-backend`: 3+ Node.js replicas + ClusterIP Service + HPA (`foundly-backend-hpa`) + PDB + zone topology spread + pod anti-affinity.
- `foundly-worker`: Singleton worker deployment using MongoDB `DistributedLocks` for multi-replica safety.
- `foundly-alb-ingress`: AWS Load Balancer Controller Ingress with ACM TLS redirect (`443`) and `/api`, `/uploads`, `/` path routing.
- `NetworkPolicy`, `ResourceQuota`, and `LimitRange` enforce namespace isolation and resource bounds.

## Applying & Validating Manifests

```bash
kubectl kustomize k8s/overlays/production
kubectl apply -k k8s/overlays/production
kubectl -n foundly rollout status deployment/foundly-backend
```

## Troubleshooting

```bash
kubectl -n foundly get pods,hpa,pdb,ingress
kubectl -n foundly logs deployment/foundly-backend --tail=100
```
