import fs from 'node:fs';
import path from 'node:path';

const targetDir = fs.existsSync('dist-prod') ? 'dist-prod' : 'dist';
const rootDir = path.join(process.cwd(), targetDir);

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

const htmlFiles = walkHtml(rootDir);
let internalLinks = 0;
let broken404 = 0;
let emptyLinks = 0;
let badAnchors = 0;
let localhostLeaks = 0;
let brokenAssets = 0;
const issues = [];
const inboundCount = new Map();
const indexableUrls = new Set();

for (const file of htmlFiles) {
  const rel = '/' + path.relative(rootDir, file).replace(/\\/g, '/');
  const route = rel === '/index.html' ? '/' : rel.replace(/\/index\.html$/, '/');
  inboundCount.set(route, 0);
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf-8');
  const relFile = path.relative(rootDir, file).replace(/\\/g, '/');
  const route = relFile === 'index.html' ? '/' : '/' + relFile.replace(/\/index\.html$/, '/');

  const isNoIndex = /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);
  if (!isNoIndex && route !== '/404.html') {
    indexableUrls.add(`https://shadowguide.click${route}`);
  }

  if (/(?:href|src|content)="[^"]*(?:localhost:|127\.0\.0\.1)/i.test(html)) {
    localhostLeaks++;
    issues.push(`${relFile}: localhost leak in attribute`);
  }

  const htmlNoScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const ids = new Set([...htmlNoScripts.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));

  for (const m of htmlNoScripts.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)) {
    const href = m[1];
    if (href === '' || href === '#' || href.startsWith('javascript:')) {
      emptyLinks++;
      issues.push(`${relFile}: empty/pseudo href "${href}"`);
      continue;
    }
    if (href.startsWith('#')) {
      if (!ids.has(href.slice(1))) {
        badAnchors++;
        issues.push(`${relFile}: missing anchor ${href}`);
      }
      continue;
    }
    if (href.startsWith('/')) {
      internalLinks++;
      const [cleanPath, hash] = href.split('#');
      if (cleanPath === '/rss.xml' || cleanPath === '/sitemap-index.xml') continue;
      const diskPath = cleanPath.endsWith('/')
        ? path.join(rootDir, cleanPath.slice(1), 'index.html')
        : path.join(rootDir, cleanPath.slice(1));
      if (!fs.existsSync(diskPath)) {
        broken404++;
        issues.push(`${relFile}: broken internal link ${href}`);
      } else {
        inboundCount.set(cleanPath, (inboundCount.get(cleanPath) || 0) + 1);
        if (hash) {
          const targetHtml = fs.readFileSync(diskPath, 'utf-8');
          if (!targetHtml.includes(`id="${hash}"`)) {
            badAnchors++;
            issues.push(`${relFile}: missing target anchor ${href}`);
          }
        }
      }
    }
  }

  // Check local images/scripts/styles
  for (const m of html.matchAll(/(?:src|href)="(\/(?:images|logo|favicon|apple-touch-icon|_astro)[^"?#]*)"/gi)) {
    const assetPath = path.join(rootDir, m[1].slice(1));
    if (!fs.existsSync(assetPath)) {
      brokenAssets++;
      issues.push(`${relFile}: missing asset ${m[1]}`);
    }
  }
}

// Compare Sitemap vs indexableUrls
let sitemapDiff = 0;
const sitemap0Path = path.join(rootDir, 'sitemap-0.xml');
const sitemapUrls = new Set();
if (fs.existsSync(sitemap0Path)) {
  const smXml = fs.readFileSync(sitemap0Path, 'utf-8');
  for (const m of smXml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    sitemapUrls.add(m[1]);
  }
  const missingInSitemap = [...indexableUrls].filter((u) => !sitemapUrls.has(u));
  const extraInSitemap = [...sitemapUrls].filter((u) => !indexableUrls.has(u));
  sitemapDiff = missingInSitemap.length + extraInSitemap.length;
  if (sitemapDiff > 0) {
    issues.push(`Sitemap diff: missing=${missingInSitemap.join(',')}; extra=${extraInSitemap.join(',')}`);
  }
}

const orphans = [...inboundCount.entries()]
  .filter(([r, c]) => c === 0 && r !== '/' && r !== '/404.html')
  .map(([r]) => r);

console.log(JSON.stringify({
  htmlPages: htmlFiles.length,
  indexablePages: indexableUrls.size,
  sitemapUrls: sitemapUrls.size,
  sitemapBidirectionalDiff: sitemapDiff,
  internalLinks,
  broken404,
  emptyLinks,
  badAnchors,
  brokenAssets,
  localhostLeaks,
  orphanCount: orphans.length,
  orphans: orphans.slice(0, 10),
  issues: issues.slice(0, 60),
}, null, 2));

if (broken404 + emptyLinks + badAnchors + brokenAssets + localhostLeaks + sitemapDiff + orphans.length > 0) {
  process.exit(1);
}
