/**
 * AFF CI Build Pipeline
 * ─────────────────────────────────────────────────────────────────────────────
 * Orchestrates a full production build:
 *   1. Build shared library
 *   2. Build all remote MFEs
 *   3. Compute SHA-384 SRI hashes from each remoteEntry.js artifact
 *   4. Patch apps/host/public/remotes.json with real integrity values
 *   5. Run host production build (policy guard will now pass)
 *   6. Restore remotes.json to placeholder state (so git diff stays clean
 *      and the next CI run recomputes fresh hashes)
 *
 * Usage:
 *   node ci-build.mjs                  # full production pipeline
 *   node ci-build.mjs --skip-restore   # keep patched remotes.json in place
 */

import { execSync } from 'child_process';
import { createHash } from 'crypto';
import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const skipRestore = process.argv.includes('--skip-restore');

const log = (msg, level = 'INFO') =>
  console.log(`[${new Date().toISOString()}] [${level}] ${msg}`);

const run = (cmd, label) => {
  log(`Running: ${label ?? cmd}`);
  execSync(cmd, { stdio: 'inherit' });
};

// Remote name → dist location
const REMOTES = [
  { name: 'dashboard', port: 3001 },
  { name: 'catalog',   port: 3002 },
  { name: 'health',    port: 3003 },
  { name: 'trace',     port: 3004 },
  { name: 'alerts',    port: 3005 },
];

const MANIFEST_PATH = resolve(__dirname, 'apps/host/public/remotes.json');

function computeSRI(filePath) {
  const content = readFileSync(filePath);
  const hash = createHash('sha384').update(content).digest('base64');
  return `sha384-${hash}`;
}

function patchManifest(hashes) {
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf-8'));
  for (const [name, integrity] of Object.entries(hashes)) {
    manifest.environments.production.remotes[name].integrity = integrity;
  }
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  log(`remotes.json patched with real SRI hashes.`);
}

function restoreManifest() {
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf-8'));
  for (const name of Object.keys(manifest.environments.production.remotes)) {
    manifest.environments.production.remotes[name].integrity = 'sha384-REPLACE_AFTER_CI_BUILD';
  }
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  log('remotes.json restored to placeholder state.');
}

async function main() {
  log('═══ AFF CI PRODUCTION BUILD ═══');

  // Step 1: Shared library
  run('npm run build --workspace=packages/shared', 'Build @aff/shared');

  // Step 2: Remote MFEs
  for (const r of REMOTES) {
    run(`npm run build --workspace=apps/${r.name}`, `Build @aff/${r.name}`);
  }

  // Step 3: Compute SRI hashes from freshly built remoteEntry.js files
  log('Computing SRI hashes from remote artifacts...');
  const hashes = {};
  for (const r of REMOTES) {
    const entryPath = resolve(__dirname, `apps/${r.name}/dist/assets/remoteEntry.js`);
    hashes[r.name] = computeSRI(entryPath);
    log(`  ${r.name}: ${hashes[r.name]}`);
  }

  // Step 4: Patch manifest
  patchManifest(hashes);

  // Step 5: Host production build (policy guard now has real hashes)
  try {
    run('npm run build --workspace=apps/host', 'Build @aff/host (production)');
    log('Production build complete.', 'SUCCESS');
  } finally {
    // Step 6: Restore placeholders so git status stays clean
    if (!skipRestore) {
      restoreManifest();
    }
  }
}

main().catch(err => {
  console.error('[FATAL]', err.message);
  // Always restore manifest on failure
  try { restoreManifest(); } catch (_ignored) { /* ignore */ }
  process.exit(1);
});
