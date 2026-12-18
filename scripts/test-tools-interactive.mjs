import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const rootDir = path.join(process.cwd(), 'dist-prod');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('404');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
});

const results = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  // 1. per-gb-cost: normal, update, 0, negative, empty
  await page.goto(`${baseUrl}/tools/per-gb-cost/`, { waitUntil: 'networkidle' });
  const t1Init = await page.textContent('#t-out');
  await page.fill('#p-price', '109');
  await page.fill('#p-gb', '70');
  await page.selectOption('#p-cycle', 'annual');
  await page.fill('#p-disc', '1');
  const t1Annual = await page.textContent('#t-out');
  await page.fill('#p-price', '-5');
  const t1Neg = await page.textContent('#t-out');
  await page.fill('#p-price', '');
  const t1Empty = await page.textContent('#t-out');
  results.push({
    tool: 'per-gb-cost',
    pass: Boolean(t1Init?.includes('0.147') && t1Annual?.includes('0.130') && t1Neg?.includes('无法计算') && t1Empty?.includes('无法计算')),
  });

  // 2. effective-traffic-cost: verify both 22/150/1x/50 and 20/120/2x/30 + 0 + over-limit
  await page.goto(`${baseUrl}/tools/effective-traffic-cost/`, { waitUntil: 'networkidle' });
  const t2A = await page.textContent('#t-out');
  await page.fill('#e-price', '20');
  await page.fill('#e-gb', '120');
  await page.fill('#e-mult', '2');
  await page.fill('#e-used', '30');
  const t2B = await page.textContent('#t-out');
  await page.fill('#e-used', '70');
  const t2Over = await page.textContent('#e-warn');
  await page.fill('#e-mult', '0');
  const t2Zero = await page.textContent('#e-warn');
  results.push({
    tool: 'effective-traffic-cost',
    pass: Boolean(
      t2A?.includes('0.440') && t2A?.includes('33.33%') && t2A?.includes('100.0 GB') &&
      t2B?.includes('60.0 GB') && t2B?.includes('0.333') && t2B?.includes('0.667') &&
      t2Over?.includes('已超过') && t2Zero?.includes('大于 0')
    ),
  });

  // 3. monthly-vs-annual
  await page.goto(`${baseUrl}/tools/monthly-vs-annual/`, { waitUntil: 'networkidle' });
  await page.fill('#m-price', '18');
  await page.fill('#a-price', '89');
  const t3 = await page.textContent('#t-out');
  results.push({
    tool: 'monthly-vs-annual',
    pass: Boolean(t3?.includes('216.00') && t3?.includes('7.42') && t3?.includes('127.00')),
  });

  // 4. multiplier-converter
  await page.goto(`${baseUrl}/tools/multiplier-converter/`, { waitUntil: 'networkidle' });
  await page.fill('#mc-gb', '120');
  await page.fill('#mc-real', '30');
  const t4Norm = await page.textContent('#t-bar');
  await page.fill('#mc-gb', '0');
  const t4Zero = await page.textContent('#t-bar');
  results.push({
    tool: 'multiplier-converter',
    pass: Boolean(t4Norm?.includes('可用60G') && t4Zero?.includes('大于 0')),
  });

  // 5. one-time-runway
  await page.goto(`${baseUrl}/tools/one-time-runway/`, { waitUntil: 'networkidle' });
  await page.fill('#o-price', '99');
  await page.fill('#o-gb', '100');
  await page.fill('#o-use', '20');
  const t5 = await page.textContent('#t-out');
  results.push({
    tool: 'one-time-runway',
    pass: Boolean(t5?.includes('5.0 个月') && t5?.includes('19.80') && t5?.includes('0.990')),
  });

  // 6. bandwidth-download-time
  await page.goto(`${baseUrl}/tools/bandwidth-download-time/`, { waitUntil: 'networkidle' });
  await page.fill('#b-mbps', '100');
  await page.fill('#b-gb', '5');
  const t6 = await page.textContent('#t-out');
  results.push({
    tool: 'bandwidth-download-time',
    pass: Boolean(t6?.includes('12.50 MB/s') && t6?.includes('400 秒')),
  });

  // 7. monthly-traffic-estimator
  await page.goto(`${baseUrl}/tools/monthly-traffic-estimator/`, { waitUntil: 'networkidle' });
  await page.fill('#u-web', '2');
  await page.fill('#u-hd', '1');
  await page.fill('#u-4k', '1');
  const t7 = await page.textContent('#t-out');
  results.push({
    tool: 'monthly-traffic-estimator',
    pass: Boolean(t7?.includes('9.2 GB/天') && t7?.includes('276 GB/月')),
  });

  // 8. budget-filter
  await page.goto(`${baseUrl}/tools/budget-filter/`, { waitUntil: 'networkidle' });
  await page.fill('#f-max', '18');
  await page.selectOption('#f-cycle', 'monthly');
  await page.fill('#f-min-gb', '100');
  const t8 = await page.textContent('#f-body');
  await page.fill('#f-max', '1');
  const t8Empty = await page.textContent('#f-body');
  results.push({
    tool: 'budget-filter',
    pass: Boolean(t8?.includes('极连云') && t8?.includes('光速云') && t8Empty?.includes('暂无匹配套餐')),
  });

  // 9. brand-comparator (select, deduplicate, mobile)
  await page.goto(`${baseUrl}/tools/brand-comparator/`, { waitUntil: 'networkidle' });
  await page.selectOption('#c-1', 'kuaili');
  await page.selectOption('#c-2', 'kuaili');
  const t9Warn = await page.textContent('#c-warn');
  await page.selectOption('#c-2', 'muguang');
  const t9Body = await page.textContent('#c-body');
  results.push({
    tool: 'brand-comparator',
    pass: Boolean(t9Warn?.includes('自动去重') && t9Body?.includes('#1') && t9Body?.includes('#6')),
  });

  // 10. cumulative-spend
  await page.goto(`${baseUrl}/tools/cumulative-spend/`, { waitUntil: 'networkidle' });
  await page.fill('#cs-first', '17.6');
  await page.fill('#cs-renew', '22');
  const t10Norm = await page.textContent('#t-bar');
  await page.fill('#cs-first', '-10');
  const t10Neg = await page.textContent('#t-bar');
  results.push({
    tool: 'cumulative-spend',
    pass: Boolean(t10Norm?.includes('259.60') && t10Neg?.includes('正数金额')),
  });

  // 11. /compare/ page add/remove/clear/reload
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/compare/`, { waitUntil: 'networkidle' });
  await page.click('#clear-compare');
  const clearedText = await page.textContent('#cp-body');
  await page.locator('#cp-chips input[value="kuaili"]').check();
  await page.locator('#cp-chips input[value="guangnianti"]').check();
  const compText = await page.textContent('#cp-body');
  results.push({
    tool: 'compare-page-mobile',
    pass: Boolean(clearedText?.includes('至少勾选') && compText?.includes('kl888') && compText?.includes('gnt80')),
  });

  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  server.close();
}
