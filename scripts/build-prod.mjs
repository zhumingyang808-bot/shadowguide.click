import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const env = {
  ...process.env,
  PUBLIC_INDEXABLE: 'true',
  ASTRO_TELEMETRY_DISABLED: '1',
};

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
console.log('Building production candidate (dist-prod/) with PUBLIC_INDEXABLE=true...');
execSync(`${npx} astro build`, { stdio: 'inherit', env });
execSync(`${npx} pagefind --site dist-prod`, { stdio: 'inherit', env });

const required = ['index.html', 'robots.txt', 'sitemap-index.xml', 'sitemap-0.xml', 'rss.xml', '404.html'];
for (const file of required) {
  const p = path.join(process.cwd(), 'dist-prod', file);
  if (!fs.existsSync(p)) {
    console.error(`MISSING required production artifact: ${p}`);
    process.exit(1);
  }
}
console.log('Production build & Pagefind indexing complete.');
