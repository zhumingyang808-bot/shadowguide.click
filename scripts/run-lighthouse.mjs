import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import lighthouse from 'lighthouse';

const rootDir = path.join(process.cwd(), 'dist-prod');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('404');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const debugPort = 9229;

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: [`--remote-debugging-port=${debugPort}`, '--no-sandbox', '--disable-gpu'],
});

const pages = [
  '/',
  '/ranking/',
  '/recommend/',
  '/brands/kuaili/',
  '/prices/',
  '/articles/01-ladder-airport-buying-guide-2026-2027/',
  '/tools/per-gb-cost/',
  '/dictionary/iplc/',
];

const results = [];

try {
  for (const p of pages) {
    for (const formFactor of ['desktop', 'mobile']) {
      const opts = {
        port: debugPort,
        output: 'json',
        logLevel: 'error',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        formFactor,
        screenEmulation: formFactor === 'desktop'
          ? { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }
          : { mobile: true, width: 390, height: 844, deviceScaleFactor: 2, disabled: false },
        throttlingMethod: 'provided',
      };
      const runnerResult = await lighthouse(`${baseUrl}${p}`, opts);
      const lhr = runnerResult.lhr;
      const row = {
        page: p,
        formFactor,
        performance: Math.round((lhr.categories.performance.score || 0) * 100),
        accessibility: Math.round((lhr.categories.accessibility.score || 0) * 100),
        bestPractices: Math.round((lhr.categories['best-practices'].score || 0) * 100),
        seo: Math.round((lhr.categories.seo.score || 0) * 100),
        lcpMs: Math.round(lhr.audits['largest-contentful-paint']?.numericValue || 0),
        cls: Number((lhr.audits['cumulative-layout-shift']?.numericValue || 0).toFixed(3)),
      };
      results.push(row);
      console.log(JSON.stringify(row));
    }
  }
  fs.mkdirSync(path.join(process.cwd(), 'reports'), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), 'reports', 'lighthouse-report.json'), JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  server.close();
}
