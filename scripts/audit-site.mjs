import { execSync } from 'node:child_process';

const steps = [
  'node scripts/audit-brands.mjs',
  'node scripts/test-pricing.mjs',
  'node scripts/test-tools.mjs',
  'node scripts/audit-affiliate.mjs',
  'node scripts/audit-links.mjs',
  'node scripts/audit-content.mjs',
];

for (const cmd of steps) {
  console.log(`\n>>> Running: ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

console.log('\nAll site audits passed.');
