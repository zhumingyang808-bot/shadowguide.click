import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.join(process.cwd(), 'dist-prod');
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

function classifyRoute(route) {
  if (route === '/') return '首页';
  if (route === '/ranking/') return '排行榜';
  if (route === '/recommend/') return '推荐页';
  if (route.startsWith('/brands/')) return route === '/brands/' ? '品牌数据库' : '品牌档案';
  if (route.startsWith('/prices/') || route === '/budget/') return '价格数据库';
  if (route === '/coupons/') return '优惠码';
  if (route.startsWith('/articles/')) {
    if (route.includes('-review/')) return '品牌评测';
    if (/\/articles\/(13|14|15|16|17|18|19|20)-/.test(route)) return '横向比较';
    if (/\/articles\/(37|38|39|40|41|42)-/.test(route)) return '客户端教程';
    return '普通技术文章';
  }
  if (route.startsWith('/dictionary/')) return '术语词典';
  if (route.startsWith('/tools/')) return '工具';
  if (['/about/', '/methodology/', '/editorial-policy/', '/corrections/', '/updates/', '/privacy/', '/terms/', '/disclaimer/'].includes(route)) return '政策页面';
  return '其他栏目';
}

const htmlFiles = walkHtml(rootDir);
const byType = new Map();
const coverageRows = [['URL', '页面类型', '允许搜索引擎索引', '包含data-pagefind-body', '未进入原因', '是否应加入']];

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf-8');
  const rel = path.relative(rootDir, file).replace(/\\/g, '/');
  const route = rel === 'index.html' ? '/' : rel === '404.html' ? '/404.html' : '/' + rel.replace(/\/index\.html$/, '/');
  const pageType = classifyRoute(route);
  const indexable = !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html) && route !== '/404.html';
  const hasPfBody = html.includes('data-pagefind-body');

  // Count affiliate links
  const anchorRegex = /<a\b([^>]*)>/gi;
  const hrefRegex = /\bhref\s*=\s*"([^"]*)"/i;
  let totalLinks = 0;
  const brandHits = new Map();
  let m;
  while ((m = anchorRegex.exec(html)) !== null) {
    const attrs = m[1];
    const hm = attrs.match(hrefRegex);
    if (!hm) continue;
    const href = hm[1];
    if (expectedUrls.has(href) || attrs.includes('data-affiliate-brand')) {
      totalLinks++;
      brandHits.set(href, (brandHits.get(href) || 0) + 1);
    }
  }
  const repeatedBrands = [...brandHits.values()].filter((c) => c > 1).reduce((s, c) => s + (c - 1), 0);

  if (!byType.has(pageType)) {
    byType.set(pageType, { pages: 0, totalLinks: 0, maxLinks: 0, repeatedLinks: 0 });
  }
  const st = byType.get(pageType);
  st.pages++;
  st.totalLinks += totalLinks;
  if (totalLinks > st.maxLinks) st.maxLinks = totalLinks;
  st.repeatedLinks += repeatedBrands;

  let reason = '已索引';
  let shouldJoin = '是';
  if (!hasPfBody) {
    if (!indexable) {
      reason = 'noindex功能/错误页排除';
      shouldJoin = '否';
    } else if (['政策页面', '其他栏目'].includes(pageType) && ['/sitemap/', '/updates/', '/privacy/', '/terms/', '/disclaimer/', '/corrections/'].includes(route)) {
      reason = '规范/地图导航页按需未加body';
      shouldJoin = '可选';
    } else {
      reason = '模板缺少data-pagefind-body';
      shouldJoin = '是';
    }
  }
  coverageRows.push([route, pageType, indexable ? '是' : '否', hasPfBody ? '是' : '否', reason, shouldJoin]);
}

const distSummary = {};
for (const [k, v] of byType.entries()) {
  distSummary[k] = {
    pages: v.pages,
    totalLinks: v.totalLinks,
    avgPerPage: Number((v.totalLinks / v.pages).toFixed(2)),
    maxOnPage: v.maxLinks,
    repeatedBrandLinks: v.repeatedLinks,
  };
}

fs.mkdirSync(path.join(process.cwd(), 'reports'), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), 'reports', 'pagefind-coverage.csv'), coverageRows.map((r) => r.join(',')).join('\n'), 'utf-8');
fs.writeFileSync(path.join(process.cwd(), 'reports', 'affiliate-distribution.json'), JSON.stringify(distSummary, null, 2), 'utf-8');

console.log('Affiliate distribution by page type:');
console.log(JSON.stringify(distSummary, null, 2));
console.log('Pagefind coverage missing indexable count:', coverageRows.filter((r) => r[2] === '是' && r[3] === '否').length);
