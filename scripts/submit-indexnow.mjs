import fs from 'node:fs';
import path from 'node:path';

const HOST = 'shadowguide.click';
const SITE = `https://${HOST}`;
const KEY = 'c0e5e3730c69248c05e13e626f61f416';
const KEY_LOCATION = `${SITE}/${KEY}.txt`;

async function waitForLiveKey(maxAttempts = 12, intervalMs = 15000) {
  for (let i = 1; i <= maxAttempts; i++) {
    try {
      const res = await fetch(KEY_LOCATION, { method: 'GET' });
      const txt = (await res.text()).trim();
      if (res.ok && txt === KEY) {
        return true;
      }
      console.log(`[Attempt ${i}/${maxAttempts}] Key URL returned HTTP ${res.status}`);
    } catch (err) {
      console.log(`[Attempt ${i}/${maxAttempts}] Waiting for ${KEY_LOCATION}: ${err.message}`);
    }
    if (i < maxAttempts) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }
  return false;
}

async function loadSitemapUrls() {
  try {
    const res = await fetch(`${SITE}/sitemap-0.xml`);
    if (res.ok) {
      const xml = await res.text();
      return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    }
  } catch {}
  const localPath = path.join(process.cwd(), 'dist-prod', 'sitemap-0.xml');
  if (fs.existsSync(localPath)) {
    const xml = fs.readFileSync(localPath, 'utf-8');
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  }
  return [];
}

const noWait = process.argv.includes('--no-wait');
const isLive = await waitForLiveKey(noWait ? 1 : 12, 15000);
if (!isLive) {
  console.error(`IndexNow aborted: ${KEY_LOCATION} is not live yet. Deploy dist-prod to ${SITE} first.`);
  process.exit(1);
}

const urlList = await loadSitemapUrls();
if (urlList.length === 0) {
  console.error('No URLs found in sitemap-0.xml.');
  process.exit(1);
}

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList,
};

const resp = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

const body = await resp.text();
console.log(`IndexNow response: HTTP ${resp.status} (${urlList.length} URLs submitted)`);
if (body) console.log(body);
if (!resp.ok && resp.status !== 202) {
  process.exit(1);
}
