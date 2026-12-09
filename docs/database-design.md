# Database Design — Foundly

## Collections & Relationships

```
Items (1) <------ (N) Claims
  |
  +--> itemReference (unique)
  +--> slug (unique)
  +--> text index (itemName, description, category, location)
  +--> compound index (category, status, reportType, createdAt)

Locations          AuditLogs (retained permanently)       DistributedLocks (TTL: expiresAt)
Categories         PlatformMetrics (aggregated cache)   AdminConfig (bootstrap credential hash)
```

## Collection Details

- **Items**: Stores sanitized public metadata alongside AES-256-GCM encrypted `encryptedContactDetails` and `privateVerificationData`, plus SHA-256 `trackingTokenHash`.
- **Claims**: Links `itemId` and `itemReference` to `claimantName`, encrypted `encryptedContactDetails`, encrypted `encryptedVerificationAnswers`, and `claimStatus` (`SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`).
- **Locations**: Normalized location registry supporting autocomplete/filtering.
- **AuditLogs**: Immutable operational log (`action`, `targetType`, `targetId`, `actorReference`, `timestamp`, `metadata`) with **no TTL deletion**.
- **DistributedLocks**: Ephemeral coordination collection using a MongoDB TTL index (`expireAfterSeconds: 0`) so scheduled jobs run safely across multiple Kubernetes pods.

## Production Database Policy

Production deployments must connect `MONGODB_URI` to a managed MongoDB Atlas cluster or replica set with VPC peering / PrivateLink—never an ephemeral single-container volume.
