import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import federation from '@originjs/vite-plugin-federation';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// ─────────────────────────────────────────────────────────────────────────────
// Remote Manifest — AUTHORITATIVE source. vite.config reads the manifest;
// no other location in the codebase should declare remote URLs.
// ─────────────────────────────────────────────────────────────────────────────
const manifestPath = resolve(__dirname, 'public/remotes.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));

function buildConfig(mode: string) {
  const env = mode === 'production' ? 'production' : 'development';
  const envManifest = manifest.environments[env];
  const policy = envManifest.policy;

  // Policy guard: fail the build fast if production remotes aren't HTTPS-ready.
  if (env === 'production' && policy.requireHTTPS) {
    for (const [name, remote] of Object.entries(envManifest.remotes as Record<string, { url: string, integrity?: string }>)) {
      if (!remote.url.startsWith('https://')) {
        throw new Error(`[AFF MANIFEST] Remote "${name}" has non-HTTPS URL in production: ${remote.url}`);
      }
      if (policy.enforceIntegrity && (!remote.integrity || remote.integrity.startsWith('sha384-REPLACE'))) {
        throw new Error(`[AFF MANIFEST] Remote "${name}" has missing or placeholder integrity in production.`);
      }
    }
  }

  // Build the federation remotes map from the manifest.
  const federationRemotes = Object.fromEntries(
    Object.entries(envManifest.remotes as Record<string, { url: string }>).map(
      ([name, r]) => [name, r.url]
    )
  );

  return defineConfig({
    plugins: [
      react(),
      tailwindcss(),
      federation({
        name: 'host-app',
        remotes: federationRemotes,
        shared: ['react', 'react-dom', 'react-router-dom'],
      }),
    ],
    define: {
      // __AFF_ALLOWED_ORIGINS__: flat array of all allowed origins for allowlist check.
      __AFF_ALLOWED_ORIGINS__: JSON.stringify(
        Object.values(envManifest.remotes as Record<string, { origin: string }>).map(r => r.origin)
      ),
      // __AFF_REMOTE_ORIGINS__: keyed map { dashboard: 'https://...' } so routes
      // derive their origin from the manifest at build time, never from hardcoded strings.
      __AFF_REMOTE_ORIGINS__: JSON.stringify(
        Object.fromEntries(
          Object.entries(envManifest.remotes as Record<string, { origin: string }>)
            .map(([name, r]) => [name, r.origin])
        )
      ),
    },
    build: {
      target: 'esnext',
      minify: false,
      cssCodeSplit: false,
    },
  });
}

export default defineConfig(({ mode }) => buildConfig(mode));
