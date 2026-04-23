import fs from 'fs';
import path from 'path';

const summaryPath = path.resolve(process.cwd(), 'coverage/coverage-summary.json');
if (!fs.existsSync(summaryPath)) {
  console.error('[quality] coverage summary not found. Run `npm run test:coverage` first.');
  process.exit(1);
}

const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf-8'));
const total = summary.total ?? {};

const statements = Number(total.statements?.pct ?? 0);
const branches = Number(total.branches?.pct ?? 0);
const functions = Number(total.functions?.pct ?? 0);
const lines = Number(total.lines?.pct ?? 0);

const qualityScore = Number(((statements + branches + functions + lines) / 4).toFixed(2));

console.log('[quality] Coverage summary');
console.log(`  statements: ${statements}%`);
console.log(`  branches:   ${branches}%`);
console.log(`  functions:  ${functions}%`);
console.log(`  lines:      ${lines}%`);
console.log(`[quality] Composite score: ${qualityScore}%`);

if (qualityScore < 95) {
  console.error('[quality] FAILED: composite quality score is below 95%.');
  process.exit(1);
}

console.log('[quality] PASSED: composite quality score is >= 95%.');
