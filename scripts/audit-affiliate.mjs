import fs from 'node:fs';
import path from 'node:path';

const targetDir = fs.existsSync('dist-prod') ? 'dist-prod' : 'dist';
const affSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/affiliate.ts'), 'utf-8');
const expectedUrls = new Set([...affSrc.matchAll(/url:\s*'([^']+)'/g)].map((m) => m[1]));

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'pagefind' || entry.name === '_astro') continue;
      walkHtml(full, out);
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const htmlFiles = walkHtml(path.join(process.cwd(), targetDir));
let totalAffLinks = 0;
const seenUrls = new Set();
let missingTarget = 0;
let missingSponsored = 0;
let missingNofollow = 0;
let missingNoopener = 0;
let missingNoreferrer = 0;
let urlMismatch = 0;
let internalNofollow = 0;
const failures = [];

const anchorRegex = /<a\b([^>]*)>/gi;
const hrefRegex = /\bhref\s*=\s*"([^"]*)"/i;
const targetRegex = /\btarget\s*=\s*"([^"]*)"/i;
const relRegex = /\brel\s*=\s*"([^"]*)"/i;

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf-8');
  const relFile = path.relative(process.cwd(), file);
  let match;
  while ((match = anchorRegex.exec(html)) !== null) {
    const attrs = match[1];
    const hrefMatch = attrs.match(hrefRegex);
    if (!hrefMatch) continue;
    const href = hrefMatch[1];
    const relMatch = attrs.match(relRegex);
    const relTokens = new Set((relMatch ? relMatch[1] : '').toLowerCase().split(/\s+/).filter(Boolean));
    const targetMatch = attrs.match(targetRegex);
    const target = targetMatch ? targetMatch[1] : '';

    const isInternal = href.startsWith('/') || href.startsWith('#') || href.startsWith('https://shadowguide.click');
    if (isInternal) {
      if (relTokens.has('nofollow') || relTokens.has('sponsored')) {
        internalNofollow++;
        failures.push(`${relFile}: internal link has nofollow/sponsored -> ${href}`);
      }
      continue;
    }

    if (expectedUrls.has(href) || attrs.includes('data-affiliate-brand')) {
      totalAffLinks++;
      seenUrls.add(href);
      if (!expectedUrls.has(href)) {
        urlMismatch++;
        failures.push(`${relFile}: affiliate URL mismatch -> ${href}`);
      }
      if (target !== '_blank') {
        missingTarget++;
        failures.push(`${relFile}: missing target="_blank" -> ${href}`);
      }
      if (!relTokens.has('sponsored')) { missingSponsored++; failures.push(`${relFile}: missing sponsored -> ${href}`); }
      if (!relTokens.has('nofollow')) { missingNofollow++; failures.push(`${relFile}: missing nofollow -> ${href}`); }
      if (!relTokens.has('noopener')) { missingNoopener++; failures.push(`${relFile}: missing noopener -> ${href}`); }
      if (!relTokens.has('noreferrer')) { missingNoreferrer++; failures.push(`${relFile}: missing noreferrer -> ${href}`); }
    }
  }
}

console.log(JSON.stringify({
  scannedHtmlPages: htmlFiles.length,
  totalCommercialLinks: totalAffLinks,
  uniqueCommercialUrls: seenUrls.size,
  missingTarget,
  missingSponsored,
  missingNofollow,
  missingNoopener,
  missingNoreferrer,
  urlMismatch,
  internalNofollow,
  failures: failures.slice(0, 20),
}, null, 2));

if (missingTarget + missingSponsored + missingNofollow + missingNoopener + missingNoreferrer + urlMismatch + internalNofollow > 0) {
  process.exit(1);
}
