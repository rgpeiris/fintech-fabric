# Axonect Fintech Canvas (AFF) Control Plane

A production-grade **Micro Frontend (MFE)** control and observability platform for banking integrations, aligned with BIAN and ISO 20022.

---

## Architecture

```
bif-ledger/
├── apps/
│   ├── host/          # Host shell — React Router + Module Federation orchestrator
│   ├── dashboard/     # Analytics Dashboard remote MFE (port 3001)
│   ├── catalog/       # API Catalog remote MFE (port 3002)
│   ├── health/        # Microservice Health remote MFE (port 3003)
│   ├── trace/         # Distributed Tracing remote MFE (port 3004)
│   └── alerts/        # Alert Center remote MFE (port 3005)
│   └── api/           # BFF + event hub + cache layer (port 3010)
├── packages/
│   └── shared/        # Typed shared library (@aff/shared) — ESM + CJS + .d.ts
├── docs/
│   ├── operational_readiness.md   # Platform/SRE handoff checklist
│   └── csp-config.ts             # CSP header reference for edge configuration
├── .github/workflows/
│   └── release.yml    # Signed artifact promotion pipeline (Cosign + SLSA)
├── ci-build.mjs       # Production build pipeline: SRI hash computation + policy gate
└── serve-mfe.mjs      # Development supervisor: build → health probe → cluster boot
```

**Federation model:** The host shell loads each remote at runtime via `@originjs/vite-plugin-federation`. Remote URLs and SRI hashes are declared in a single authoritative manifest (`apps/host/public/remotes.json`), consumed by both `vite.config.ts` and `ci-build.mjs`.

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm 10+

```bash
npm install
```

### Development

Start the full supervised cluster (builds all workspaces, polls readiness, boots host):

```bash
npm run dev
```

This runs `serve-mfe.mjs`, which:
1. Builds `@aff/shared` library
2. Builds all 5 remote MFEs in dev mode
3. Builds the host shell in dev mode (no SRI enforcement)
4. Starts BFF API service (`apps/api`, port 3010) and probes `/health/ready`
5. Polls each remote for HTTP readiness
6. Starts `vite preview` for remotes and `vite dev` for the host (port 3000)
7. Applies exponential-backoff restart policy to all processes

Open **http://localhost:3000**

### Development build only (no server)

```bash
npm run build:dev
```

### Production build (with SRI integrity verification)

```bash
npm run build
```

This runs `ci-build.mjs`, which:
1. Builds `@aff/shared`
2. Builds all 5 remote MFEs
3. Computes real `sha384-*` SRI hashes from each `remoteEntry.js`
4. Patches `remotes.json` with the real hashes
5. Runs the host in `--mode production` — build fails if any hash is a placeholder or any URL is non-HTTPS
6. Restores `remotes.json` to placeholder state (git stays clean)

> **The production build will fail by design** until `remotes.json` production URLs are updated to real HTTPS endpoints. This is the intended security gate. Use `npm run build:dev` for local verification.

### Shared library only

```bash
npm run build:shared
```

### Quality gate (95%+ target)

```bash
npm run quality
```

This runs:
1. `eslint` with zero warnings allowed
2. TypeScript strict no-emit check
3. Vitest coverage with 95% minimum thresholds
4. Security audit (`npm audit` wrapper)
5. Composite quality scoring (`>= 95%` required)

### BFF API only

```bash
npm run dev:api
```

---

## BFF Endpoints (Caching + Event Hub)

Base URL: `http://localhost:3010`

### Operational
- `GET /health/live`
- `GET /health/ready`
- `GET /health`
- `GET /metrics`
- `GET /info`
- `GET /version`
- `GET /dependencies`

### UI/BFF endpoints
- `GET /bff/v1/overview/meta`
- `GET /bff/v1/overview/kpis`
- `GET /bff/v1/services`
- `GET /bff/v1/services/:id`
- `GET /bff/v1/services/:id/endpoints`
- `GET /bff/v1/transactions/recent?limit=20`
- `GET /bff/v1/cache/stats`

### Event Hub / Log Streaming
- `GET /bff/v1/events/stream` (SSE)
- `GET /bff/v1/logs/stream` (SSE, log topic)
- `GET /bff/v1/logs/recent?limit=50`
- `POST /bff/v1/events/publish`

### Backward-compatible aliases
- `GET /api/v1/overview`
- `GET /api/v1/services`
- `GET /api/v1/services/:id`
- `GET /api/v1/services/:id/endpoints`
- `GET /api/v1/transactions`

---

## Remote Manifest

`apps/host/public/remotes.json` is the **single source of truth** for all remote URLs and SRI hashes. It is read by:
- `vite.config.ts` at build time → configures Module Federation
- `ci-build.mjs` at CI time → patches real hashes, enforces policy
- The host shell at runtime → validates remote origins via `__AFF_REMOTE_ORIGINS__`

**Development:** remote URLs point to `http://localhost:300*`, policy enforcement is relaxed.  
**Production:** remote URLs must be `https://`, all `integrity` fields must contain real hashes computed by CI.

---

## Security

The AFF MFE platform implements defence-in-depth across three layers:

| Layer | Mechanism |
|---|---|
| **Build** | Production policy gate in `vite.config.ts` blocks non-HTTPS URLs and placeholder hashes |
| **Bundle** | `__AFF_ALLOWED_ORIGINS__` and `__AFF_REMOTE_ORIGINS__` injected from manifest at build time — no hardcoded URLs in source |
| **Runtime** | `SafeRemote` validates each remote's origin against the build-time allowlist before rendering |

True fetch-level attestation (CSP `script-src` with SRI, HSTS) must be applied at the **edge/CDN layer**. See [`docs/csp-config.ts`](docs/csp-config.ts) for reference headers and nginx integration.

---

## Release Pipeline

Push a semver tag to trigger the signed release workflow:

```bash
git tag v1.2.3
git push origin v1.2.3
```

`.github/workflows/release.yml` runs:
1. `ci-build.mjs` (full production build with SRI patching)
2. Cosign keyless signing of each `remoteEntry.js`
3. SLSA provenance attestation
4. GitHub Release with bundled artifacts

---

## Operational Readiness

See [`docs/operational_readiness.md`](docs/operational_readiness.md) for the full handoff checklist covering:
- Platform controls (immutable registry, artifact signing activation)
- Security controls (WAF rules, CSP injection, secrets management)
- SRE controls (log aggregation, alerting, DR runbooks)
