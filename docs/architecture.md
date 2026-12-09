# Architecture — Foundly

## System Overview

Foundly is structured as a **Modular Monolith** backend paired with a React SPA frontend and an independent distributed-lock background worker.

```
[ Browser / Mobile ]
        |
   HTTPS (ACM TLS)
        v
[ AWS ALB Ingress ]
   |           |
   | /         | /api/* , /uploads/*
   v           v
[ Nginx ]   [ Express Modular Monolith (Node.js) ] <---> [ AWS S3 (Item Images) ]
            |   - items module
            |   - claims module
            |   - tracking module
            |   - locations module
            |   - moderation & admin auth module
            |   - analytics module
            v
      [ MongoDB Atlas ] <---> [ Foundly Worker (Cron + DistributedLock) ]
```

## Architectural Decisions

1. **Modular Monolith over Microservices**: All domain modules (`items`, `claims`, `locations`, `tracking`, `moderation`, `analytics`) share transactional MongoDB connections and centralized middleware (`requestId`, `rateLimit`, `validation`, `security`, `error`) without network-hop overhead.
2. **Zero-Account Public Access with Secret Capability**: Public reporters receive a one-time cryptographic `trackingToken` (`FNDSEC-...`) whose SHA-256 hash is stored in MongoDB, enabling private claim review without forcing public registration.
3. **Separated Administrative Boundary**: Admin routes (`/api/v1/admin/*`) enforce OIDC or server-side `scrypt` authentication with HMAC-SHA256 Bearer tokens and record every mutation in `AuditLogs`.
4. **Known Limitations**: Real-time email/SMS delivery in `notification.service.js` logs structured notification events by default and requires wiring AWS SES/SNS credentials for external delivery.
