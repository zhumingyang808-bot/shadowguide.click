import fs from 'node:fs';
import path from 'node:path';

const tools = [
  'per-gb-cost',
  'effective-traffic-cost',
  'monthly-vs-annual',
  'multiplier-converter',
  'one-time-runway',
  'bandwidth-download-time',
  'monthly-traffic-estimator',
  'budget-filter',
  'brand-comparator',
  'cumulative-spend',
];

const targetDir = fs.existsSync('dist-prod') ? 'dist-prod' : 'dist';
for (const slug of tools) {
  const htmlPath = path.join(process.cwd(), targetDir, 'tools', slug, 'index.html');
  if (!fs.existsSync(htmlPath)) {
    console.error(`Missing tool page: ${htmlPath}`);
    process.exit(1);
  }
  const html = fs.readFileSync(htmlPath, 'utf-8');
  if (!html.includes('id="tool-app"') || !html.includes('id="tool-dataset"')) {
    console.error(`Tool page missing interactive mount: ${slug}`);
    process.exit(1);
  }
}
console.log(`test-tools: Verified all ${tools.length} interactive tool pages in ${targetDir}/.`);
