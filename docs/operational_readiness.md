# AFF MFE Platform — Operational Readiness Checklist

> **Purpose:** Handoff contract between the AFF frontend codebase and
> Platform/SRE/Security teams responsible for production operations.
>
> **Legend:**
> ✅ Implemented in this repo — no further action needed
> 🟡 Scaffolded in this repo — requires infrastructure wiring by Platform
> 🔴 Outside repo scope — must be owned by Platform/Security/SRE

---

## 1. Artifact Integrity & Provenance

| Control | Status | Owner | Notes |
|---|---|---|---|
| SRI hashes computed per build | ✅ | This repo | `ci-build.mjs` computes `sha384-*` per `remoteEntry.js` via `crypto.createHash` |
| Hashes enforced at build gate | ✅ | This repo | `vite.config.ts` production guard throws on placeholder or non-HTTPS values |
| Hashes written to versioned manifest | ✅ | This repo | `apps/host/public/remotes.json` patched by CI pipeline and restored post-build |
| Cosign keyless artifact signing | 🟡 | Platform/CI | `.github/workflows/release.yml` wires Cosign OIDC — requires OIDC provider trust configured in GitHub environment settings |
| SLSA provenance attestation | 🟡 | Platform/CI | `actions/attest-build-provenance` in workflow — requires GitHub Enterprise attestation or SLSA GitHub generator enabled |
| Immutable artifact registry | 🔴 | Platform | Push signed bundles to an OCI/S3 registry with object-lock; CDN pull from registry only |
| Release fingerprint pinning in CD | 🔴 | Platform | Deployment pipeline must `cosign verify-blob` before promoting to edge CDN |

**Integration step for Platform:**
```bash
# Verify a remote artifact before promoting to CDN
cosign verify-blob \
  --signature apps/dashboard/dist/assets/remoteEntry.js.sig \
  apps/dashboard/dist/assets/remoteEntry.js
```

---

## 2. Content Security Policy & Transport Security

| Control | Status | Owner | Notes |
|---|---|---|---|
| CSP reference configuration | 🟡 | Platform | `docs/csp-config.ts` defines dev and production headers with all required directives |
| CSP enforcement at edge | 🔴 | Platform | Apply `PRODUCTION_CSP` headers at CDN/WAF response layer — **not** in app JS |
| SRI hashes in CSP `script-src` | 🔴 | Platform | Inject from `remotes.json` at deploy time via your edge templating engine |
| `Strict-Transport-Security` (HSTS) | 🔴 | Platform | `max-age=31536000; includeSubDomains; preload` — set at ingress/CDN |
| TLS 1.2 minimum at remote origins | 🔴 | Platform | Ingress/gateway TLS policy |
| WAF allowlist for remote origins | 🔴 | Security | Block all non-`*.aff.internal` origins at WAF for production traffic |

**Integration step for Platform (Nginx example):**
```nginx
# /etc/nginx/conf.d/aff-csp.conf
# Inject SRI hashes from remotes.json at deploy time via envsubst or consul-template
add_header Content-Security-Policy "
  default-src 'self';
  script-src 'self'
    https://dashboard.aff.internal '${DASHBOARD_SRI_HASH}'
    https://catalog.aff.internal '${CATALOG_SRI_HASH}'
    https://health.aff.internal '${HEALTH_SRI_HASH}'
    https://trace.aff.internal '${TRACE_SRI_HASH}'
    https://alerts.aff.internal '${ALERTS_SRI_HASH}';
  connect-src 'self' https://*.aff.internal https://api.aff.internal;
  frame-ancestors 'none';
  upgrade-insecure-requests;
" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
```

The SRI hash values to use are the `integrity` fields from `remotes.json` after a successful `ci-build.mjs` run.

---

## 3. Runtime Observability & SOC Integration

| Control | Status | Owner | Notes |
|---|---|---|---|
| MFE failure telemetry (client-side) | ✅ | This repo | `RemoteErrorBoundary.logTelemetry()` emits structured events with Trace IDs |
| Supervisor structured logging | ✅ | This repo | `serve-mfe.mjs` emits ISO-timestamp, level-tagged logs to stdout |
| Host + remote readiness probes | ✅ | This repo | `serve-mfe.mjs` polls HTTP before marking platform UP |
| Telemetry endpoint wiring | 🔴 | Platform | Uncomment `fetch('/api/telemetry/mfe-failure', ...)` in `RemoteErrorBoundary.tsx` once ingest endpoint exists |
| Log aggregation | 🔴 | SRE | Pipe container stdout to Splunk/ELK/Datadog; no in-repo changes needed |
| Alerting on MFE failure rate | 🔴 | SRE | Alert on `mfe-failure` telemetry event count threshold in your SIEM |
| Distributed tracing | 🔴 | Platform | Instrument with `@opentelemetry/sdk-web`; wire to Jaeger/Tempo/Datadog APM |
| Audit log for navigation events | 🔴 | Security | Banking requirement: instrument React Router `navigate()` to emit user/session/route audit records to your SIEM |

**Integration step for Platform (telemetry endpoint):**
```tsx
// apps/host/src/RemoteErrorBoundary.tsx — logTelemetry()
// Uncomment and replace endpoint:
fetch('https://api.aff.internal/telemetry/mfe-failure', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getServiceToken()}` },
  body: JSON.stringify(payload),
});
```

---

## 4. Access Control & Secrets

| Control | Status | Owner | Notes |
|---|---|---|---|
| Environment secrets management | 🔴 | Platform | No secrets in this repo; use Vault/AWS Secrets Manager/GitHub OIDC for all API keys |
| Remote delivery endpoint auth | 🔴 | Platform | `remoteEntry.js` CDN origins should require signed URL or mTLS for private deployments |
| Tenant isolation between MFEs | 🔴 | Platform | Multi-tenant: each MFE must run at an isolated origin with strict CORS policy at gateway |
| RBAC on build pipeline | 🔴 | Platform | Only CI OIDC service accounts with scoped permissions should sign and promote artifacts |
| Secrets rotation | 🔴 | Security | Enforce rotation policy for all service accounts with access to remote delivery infrastructure |

---

## 5. Resilience & Rollback

| Control | Status | Owner | Notes |
|---|---|---|---|
| Per-remote error boundary + recovery | ✅ | This repo | `RemoteErrorBoundary` isolates failures; "Hard Reload" and "Try Re-render" strategies |
| Supervisor restart policy | ✅ | This repo | `serve-mfe.mjs` exponential-backoff restart for all processes |
| Rollback mechanism (manifest swap) | 🟡 | Platform | See procedure below |
| Blue/green remote promotion | 🔴 | Platform | CDN routing switch between `/v1/remoteEntry.js` and `/v2/remoteEntry.js` |
| DR failover runbook | 🔴 | SRE | Document recovery steps for: CDN origin down, host failure, compromised artifact |
| Failure injection tests | 🔴 | SRE | Serve a broken `remoteEntry.js` in staging; verify `RemoteErrorBoundary` isolation |

**Rollback procedure (Platform):**
```bash
# 1. Edit remotes.json production entry for the affected remote
#    Change: "url" → previous release URL, "integrity" → previous release hash
# 2. Re-run host-only production build (picks up updated manifest)
npm run build --workspace=apps/host
# 3. Deploy updated apps/host/dist/ to CDN — guest apps are stateless,
#    no other changes needed. Rollback is complete in < 5 minutes.
```

---

## Summary

### Repository provides (complete)
- Manifest-driven, policy-gated, SRI-verified federated build pipeline
- Signed artifact workflow scaffolding (Cosign + SLSA)
- Per-remote error boundaries with structured telemetry hooks
- Health-probed supervisor with exponential-backoff restart policy
- CSP header reference configuration for edge integration
- This operational readiness checklist as source-controlled documentation

### Platform/Security/SRE must complete
| Team | Primary items |
|---|---|
| **Platform** | OIDC trust for Cosign, immutable artifact registry, CSP edge injection, telemetry endpoint |
| **Security** | WAF origin allowlist, SRI in `script-src`, access control on CDN delivery, secrets rotation |
| **SRE** | Log aggregation pipeline, SIEM alerting, DR runbook, failure injection tests in staging |
