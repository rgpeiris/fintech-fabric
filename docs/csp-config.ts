/**
 * AFF Host — Content Security Policy configuration
 *
 * Apply these headers at your reverse-proxy / CDN edge layer.
 * This is NOT a Node server — it's a reference config for Nginx,
 * Cloudflare Workers, AWS CloudFront Functions, or equivalent.
 *
 * IMPORTANT: SRI hash values in script-src must match what
 * ci-build.mjs computes and writes to remotes.json each release.
 * Update them as part of the CI/CD release pipeline.
 */

export const DEVELOPMENT_CSP = {
  'Content-Security-Policy': [
    "default-src 'self'",
    // Allow federation remotes from localhost ports in dev
    "script-src 'self' 'unsafe-eval' http://localhost:3001 http://localhost:3002 http://localhost:3003 http://localhost:3004 http://localhost:3005",
    "connect-src 'self' http://localhost:3001 http://localhost:3002 http://localhost:3003 http://localhost:3004 http://localhost:3005",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

/**
 * Production CSP — strict.
 * All remote origins must be HTTPS. Script SRI hashes are injected by CI.
 * Replace {{SRI_HASH_*}} tokens with values from the release remotes.json.
 */
export const PRODUCTION_CSP = {
  'Content-Security-Policy': [
    "default-src 'self'",
    // Strict script-src: only known HTTPS origins with SRI hashes
    [
      "script-src 'self'",
      "https://dashboard.aff.internal",
      "https://catalog.aff.internal",
      "https://health.aff.internal",
      "https://trace.aff.internal",
      "https://alerts.aff.internal",
      // SRI hashes injected by CI from remotes.json — DO NOT hardcode here.
      // Example: "'sha384-...' 'sha384-...'"
      // Use your edge config templating to inject from the release manifest.
    ].join(' '),
    [
      "connect-src 'self'",
      "https://dashboard.aff.internal",
      "https://catalog.aff.internal",
      "https://health.aff.internal",
      "https://trace.aff.internal",
      "https://alerts.aff.internal",
      "https://api.aff.internal", // telemetry endpoint
    ].join(' '),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https:",
    "frame-ancestors 'none'",        // clickjacking protection
    "base-uri 'self'",               // prevent base tag injection
    "form-action 'self'",
    "upgrade-insecure-requests",     // force HTTPS on mixed content
    "block-all-mixed-content",
  ].join('; '),

  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
