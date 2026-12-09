provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "github_repo" {
  type    = string
  default = "example-org/foundly"
}

module "vpc" {
  source = "../../modules/vpc"
}

module "eks" {
  source             = "../../modules/eks"
  project_name       = "foundly"
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
}

module "storage_iam" {
  source            = "../../modules/storage-iam"
  project_name      = "foundly"
  oidc_provider_arn = module.eks.oidc_provider_arn
  oidc_issuer_url   = module.eks.oidc_issuer_url
  github_repo       = var.github_repo
}

output "eks_cluster_name" {
  value = module.eks.cluster_name
}

output "uploads_bucket" {
  value = module.storage_iam.s3_bucket_name
}
