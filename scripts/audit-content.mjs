import fs from 'node:fs';
import path from 'node:path';

const articlesDir = path.join(process.cwd(), 'src', 'content', 'articles');
const dictDir = path.join(process.cwd(), 'src', 'content', 'dictionary');

function stripNonProse(md) {
  let text = md.replace(/^---[\s\S]*?---\s*/, '');
  text = text.replace(/```[\s\S]*?```/g, '');
  text = text.replace(/`[^`]+`/g, '');
  text = text.replace(/<[^>]+>/g, '');
  text = text.replace(/https?:\/\/\S+/g, '');
  // Remove markdown tables
  text = text.replace(/^\|.*\|$/gm, '');
  // Remove markdown headings/list/link syntax
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  text = text.replace(/[#>*_\-|]/g, '');
  return text;
}

function countChineseChars(text) {
  const matches = text.match(/[\u4e00-\u9fff]/g);
  return matches ? matches.length : 0;
}

function get10Grams(text) {
  const clean = text.replace(/[^\u4e00-\u9fff]/g, '');
  const grams = new Set();
  for (let i = 0; i <= clean.length - 10; i++) {
    grams.add(clean.slice(i, i + 10));
  }
  return grams;
}

function jaccard(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const g of a) if (b.has(g)) inter++;
  return inter / (a.size + b.size - inter);
}

const forbidden = ['未核实', '尚未实测', '商业指定顺序', '非实测排名', '本站尚未独立实测', '规则待核实', '15元月狸', '月狸'];
let forbiddenHits = 0;

function auditCollection(dir) {
  if (!fs.existsSync(dir)) return { items: [], totalChars: 0, maxSim: 0, over8: 0, over15: 0, pairs: 0 };
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
  const items = [];
  for (const f of files) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf-8');
    const prose = stripNonProse(raw);
    const chars = countChineseChars(prose);
    for (const bad of forbidden) {
      if (prose.includes(bad)) {
        forbiddenHits++;
        console.error(`Forbidden phrase "${bad}" in ${f}`);
      }
    }
    items.push({ file: f, chars, grams: get10Grams(prose) });
  }
  let maxSim = 0;
  let over8 = 0;
  let over15 = 0;
  let pairs = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      pairs++;
      const sim = jaccard(items[i].grams, items[j].grams);
      if (sim > maxSim) maxSim = sim;
      if (sim > 0.08) over8++;
      if (sim > 0.15) over15++;
    }
  }
  const totalChars = items.reduce((s, it) => s + it.chars, 0);
  return {
    items: items.map(({ file, chars }) => ({ file, chars })),
    totalChars,
    pairs,
    maxSimPct: Number((maxSim * 100).toFixed(2)),
    over8,
    over15,
  };
}

const artRes = auditCollection(articlesDir);
const dictRes = auditCollection(dictDir);

console.log(JSON.stringify({
  articleCount: artRes.items.length,
  articleTotalChars: artRes.totalChars,
  articlePairs: artRes.pairs,
  articleMaxSimPct: artRes.maxSimPct,
  articleOver8Pct: artRes.over8,
  articleOver15Pct: artRes.over15,
  dictCount: dictRes.items.length,
  dictTotalChars: dictRes.totalChars,
  dictPairs: dictRes.pairs,
  dictMaxSimPct: dictRes.maxSimPct,
  forbiddenHits,
  articles: artRes.items,
  dictionary: dictRes.items,
}, null, 2));

if (forbiddenHits > 0) process.exit(1);
