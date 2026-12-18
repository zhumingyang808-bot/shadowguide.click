import fs from 'node:fs';
import path from 'node:path';

const brandsSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/brands.ts'), 'utf-8');
const plansSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/plans.ts'), 'utf-8');
const affSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/affiliate.ts'), 'utf-8');

const brandIds = [...brandsSrc.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
const uniqueBrandIds = new Set(brandIds);
if (brandIds.length !== 30 || uniqueBrandIds.size !== 30) {
  console.error(`Expected 30 unique brands, got ${brandIds.length} (${uniqueBrandIds.size} unique).`);
  process.exit(1);
}

const expectedTop6 = ['kuaili', 'jilianyun', 'guangnianti', 'dalaoyun', 'guangsuyun', 'muguang'];
for (let i = 0; i < 6; i++) {
  if (brandIds[i] !== expectedTop6[i]) {
    console.error(`Top-6 order mismatch at index ${i}: expected ${expectedTop6[i]}, got ${brandIds[i]}`);
    process.exit(1);
  }
}

const planIds = [...plansSrc.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
if (planIds.length !== 42) {
  console.error(`Expected 42 plans, got ${planIds.length}`);
  process.exit(1);
}

if (plansSrc.includes('月狸') || brandsSrc.includes('月狸')) {
  console.error('Discontinued 15元月狸 found in brand/plan data!');
  process.exit(1);
}

// Check all 30 affiliate URLs exist
const affIds = [...affSrc.matchAll(/brandId:\s*'([^']+)'/g)].map((m) => m[1]);
if (affIds.length !== 30) {
  console.error(`Expected 30 affiliate entries, got ${affIds.length}`);
  process.exit(1);
}

console.log('audit-brands: 30 unique brands, 42 plans, locked top-6 order, 30 affiliate entries verified.');
