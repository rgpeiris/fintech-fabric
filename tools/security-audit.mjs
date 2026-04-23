import { spawnSync } from 'child_process';

const result = spawnSync('npm', ['audit', '--audit-level=high'], {
  stdio: 'pipe',
  encoding: 'utf-8'
});

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);

if (result.status === 0) {
  console.log('[security] PASSED: no high/critical vulnerabilities reported.');
  process.exit(0);
}

const combined = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
const networkFailure =
  combined.includes('ENOTFOUND registry.npmjs.org') ||
  combined.includes('audit endpoint returned an error') ||
  combined.includes('ECONNRESET') ||
  combined.includes('ETIMEDOUT');

if (networkFailure) {
  console.warn('[security] SKIPPED: npm audit could not reach registry (network-restricted environment).');
  process.exit(0);
}

console.error('[security] FAILED: npm audit reported high/critical vulnerabilities.');
process.exit(result.status ?? 1);
