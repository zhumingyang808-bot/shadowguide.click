import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const rootDir = path.join(process.cwd(), 'dist-prod');
const shotDir = path.join(process.cwd(), 'reports', 'screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.pagefind': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    const notFoundPath = path.join(rootDir, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.existsSync(notFoundPath) ? fs.readFileSync(notFoundPath) : '404 Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
});

const report = {
  http404Checks: [],
  viewports: [],
  dynamicAffiliateChecks: [],
  pagefindSearch: [],
  toolsLiveChecks: [],
  consoleErrors: [],
  failedRequests: [],
  screenshots: [],
};

try {
  // 1. Check 3 random 404 paths
  for (const p of ['/nonexistent-alpha/', '/random-missing-page-999/', '/brands/does-not-exist/']) {
    const r = await fetch(`${baseUrl}${p}`);
    report.http404Checks.push({ path: p, status: r.status });
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') report.consoleErrors.push(`${page.url()}: ${msg.text()}`);
  });
  page.on('requestfailed', (req) => {
    report.failedRequests.push(`${req.url()} (${req.failure()?.errorText})`);
  });

  // 2. Dynamic DOM affiliate check on interactive pages
  for (const route of ['/', '/ranking/', '/brands/kuaili/', '/coupons/', '/compare/', '/tools/budget-filter/', '/tools/brand-comparator/']) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    const affCheck = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a[href^="http"]')).filter((a) => !a.getAttribute('href')?.startsWith('https://shadowguide.click'));
      let bad = 0;
      for (const a of links) {
        const target = a.getAttribute('target');
        const rel = new Set((a.getAttribute('rel') || '').toLowerCase().split(/\s+/));
        if (target !== '_blank' || !rel.has('sponsored') || !rel.has('nofollow') || !rel.has('noopener') || !rel.has('noreferrer')) {
          bad++;
        }
      }
      return { totalExternal: links.length, bad };
    });
    report.dynamicAffiliateChecks.push({ route, ...affCheck });
  }

  // 3. 11 Viewports check
  const viewports = [
    [320, 568], [360, 800], [375, 812], [390, 844], [414, 896], [430, 932],
    [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080],
  ];
  for (const [w, h] of viewports) {
    await page.setViewportSize({ width: w, height: h });
    let maxOverflow = 0;
    let brokenImgs = 0;
    for (const r of ['/', '/ranking/', '/articles/01-ladder-airport-buying-guide-2026-2027/', '/tools/per-gb-cost/']) {
      await page.goto(`${baseUrl}${r}`, { waitUntil: 'networkidle' });
      const res = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        const broken = Array.from(document.querySelectorAll('img')).filter((img) => img.complete && img.naturalWidth === 0).length;
        return { overflow, broken };
      });
      if (res.overflow > maxOverflow) maxOverflow = res.overflow;
      brokenImgs += res.broken;
    }
    report.viewports.push({ viewport: `${w}x${h}`, overflowPx: maxOverflow, brokenImgs, pass: maxOverflow <= 0 && brokenImgs === 0 });
  }

  // 4. Pagefind search test
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/search/`, { waitUntil: 'networkidle' });
  const keywords = ['快狸', '暮光加速', '极连云', 'IEPL', 'IPLC', '梯子推荐', '20元', '403', '年付', '流量倍率', '不存在的随机测试词xyz123'];
  for (const kw of keywords) {
    await page.fill('#pf-query', kw);
    await page.waitForTimeout(450);
    const statusText = await page.textContent('#pf-status');
    const count = await page.locator('#pf-results .pf-card').count();
    report.pagefindSearch.push({ keyword: kw, resultsShown: count, status: statusText?.trim() });
  }

  // 5. All 10 tools live browser check
  const toolSlugs = [
    'per-gb-cost', 'effective-traffic-cost', 'monthly-vs-annual', 'multiplier-converter',
    'one-time-runway', 'bandwidth-download-time', 'monthly-traffic-estimator',
    'budget-filter', 'brand-comparator', 'cumulative-spend',
  ];
  for (const slug of toolSlugs) {
    await page.goto(`${baseUrl}/tools/${slug}/`, { waitUntil: 'networkidle' });
    const text = await page.textContent('#tool-app');
    const hasBadToken = /\b(NaN|Infinity|undefined)\b/.test(text || '');
    report.toolsLiveChecks.push({ slug, rendered: (text || '').length > 20, hasBadToken });
  }

  // 6. Capture 17 required screenshots
  async function scrollToLoadAll() {
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 80));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 200));
    });
  }

  async function snap(name, url, width, height, fullPage = false, scrollTarget = null) {
    await page.setViewportSize({ width, height });
    await page.goto(`${baseUrl}${url}`, { waitUntil: 'networkidle' });
    if (fullPage) await scrollToLoadAll();
    if (scrollTarget) {
      await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
      }, scrollTarget);
      await page.waitForTimeout(250);
    }
    const outPath = path.join(shotDir, `${name}.png`);
    await page.screenshot({ path: outPath, fullPage });
    report.screenshots.push(`reports/screenshots/${name}.png`);
  }

  await snap('01-home-1440-above-fold', '/', 1440, 900);
  await snap('02-home-1920-above-fold', '/', 1920, 1080);
  await snap('03-hero-aurora-closeup', '/', 1440, 640);
  await snap('04-home-full-length', '/', 1440, 900, true);
  await snap('05-ranking-top6', '/ranking/', 1440, 900);
  await snap('06-kuaili-polar-fox', '/', 1440, 900, false, '.section-fox-feature');
  await snap('07-prices-database', '/prices/', 1440, 900);
  await snap('08-brands-database', '/brands/', 1440, 900);
  await snap('09-brand-review-kuaili', '/articles/kuaili-review/', 1440, 900);
  await snap('10-pillar-article-01', '/articles/01-ladder-airport-buying-guide-2026-2027/', 1440, 900);
  await snap('11-tools-center', '/tools/', 1440, 900);
  await snap('12-knowledge-hub', '/knowledge/', 1440, 900);
  await snap('13-footer-lighthouse', '/', 1440, 900, false, '.site-footer');
  await snap('14-mobile-390-home', '/', 390, 844);
  await snap('15-mobile-320-home', '/', 320, 568);
  await snap('16-mobile-390-ranking', '/ranking/', 390, 844);
  await snap('17-mobile-390-article', '/articles/01-ladder-airport-buying-guide-2026-2027/', 390, 844);

  fs.writeFileSync(path.join(process.cwd(), 'reports', 'browser-report.json'), JSON.stringify(report, null, 2));
  console.log('Browser verification complete. Summary:', JSON.stringify({
    http404: report.http404Checks,
    viewportsPassed: `${report.viewports.filter((v) => v.pass).length}/${report.viewports.length}`,
    dynamicAffBad: report.dynamicAffiliateChecks.reduce((s, x) => s + x.bad, 0),
    pagefindMatched: report.pagefindSearch.filter((x) => x.resultsShown > 0).length,
    toolsRendered: report.toolsLiveChecks.filter((t) => t.rendered && !t.hasBadToken).length,
    consoleErrors: report.consoleErrors.length,
    failedRequests: report.failedRequests.length,
    screenshots: report.screenshots.length,
  }, null, 2));
} finally {
  await browser.close();
  server.close();
}
