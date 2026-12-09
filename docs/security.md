# Security Architecture — Foundly

## Defense-in-Depth Controls

1. **HTTP Headers & CORS**: Helmet sets strict CSP, `X-Content-Type-Options: nosniff`, and referrer policies. CORS restricts production origins via `CORS_ORIGINS`.
2. **Input Sanitization & Validation**: Every request body and query parameter is stripped of MongoDB `$` and `.` operator keys before strict Zod schema validation.
3. **Encryption at Rest**: Contact details, secret verification traits, and claim verification answers are encrypted with **AES-256-GCM** using `ENCRYPTION_KEY`. Tracking secrets are stored exclusively as **SHA-256** hashes and verified via `crypto.timingSafeEqual`.
4. **File Upload Hardening**: `multer.memoryStorage()` enforces a 5 MB limit, MIME allowlist, and **magic-byte header inspection** (`JPEG`, `PNG`, `WEBP`) before generating randomized UUID keys for S3 or path-confined local storage.
5. **Rate Limiting**: Tiered `express-rate-limit` policies protect report submissions, claim submissions, tracking verification, and admin sign-in endpoints.
6. **Administrative Isolation**: Admin tokens are HMAC-SHA256 signed and held in React memory (never `localStorage`). Every admin mutation writes to `AuditLogs`.
