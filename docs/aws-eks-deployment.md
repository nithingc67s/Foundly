# AWS EKS Deployment Guide — Foundly

## Provisioned Infrastructure (`infrastructure/terraform/`)

- **VPC Module**: Dedicated VPC (`10.20.0.0/16`), 2 public subnets (ALB), 2 private subnets (EKS worker nodes), Internet Gateway, and NAT Gateway.
- **EKS Module**: EKS 1.31 cluster, private managed node group (`t3.medium`, min 2 / max 6), control plane logs (`api`, `audit`, `authenticator`), and EKS OIDC provider for IRSA.
- **Storage & IAM Module**: Immutable-tag ECR repositories (`foundly-frontend`, `foundly-backend`, `foundly-worker`), encrypted S3 bucket for uploads, IRSA workload role (`foundly-eks-workload-role`), and GitHub Actions OIDC deploy role (`foundly-github-actions-deploy`).

## Required Prerequisites

1. **AWS Load Balancer Controller** installed in `kube-system` so `Ingress` provisions an AWS ALB.
2. **AWS Certificate Manager (ACM)** TLS certificate ARN set in `k8s/base/ingress.yaml` and **Route 53** ALIAS record pointing your domain to the ALB DNS name.
3. **Managed MongoDB Atlas** cluster connected via PrivateLink or IP allowlist, injected into `foundly-secrets`.

## Paid AWS Resources & Cost Awareness

Running the Terraform production stack incurs ongoing AWS charges for:
- Amazon EKS Control Plane (~$0.10/hour)
- EC2 Managed Worker Nodes (e.g., 2x `t3.medium`)
- NAT Gateway hourly & data transfer charges
- Application Load Balancer (ALB) & LCU usage
- ECR storage, S3 storage, CloudWatch Logs, and MongoDB Atlas cluster

**Do not execute `terraform apply` without explicit operator approval.**

```bash
cd infrastructure/terraform/environments/production
terraform init
terraform plan
# Only apply after operator approval:
# terraform apply
```
