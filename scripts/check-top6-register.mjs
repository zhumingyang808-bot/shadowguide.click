import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const targets = [
  ['kuaili', 'https://aolaiyun01.kuailiaff.com/#/?code=OYKzjZdm'],
  ['jilianyun', 'https://haozevpn02.jlyvipaff.com/#/?code=PeduYWnr'],
  ['guangnianti', 'https://1579.gntaff.com/#/?code=PzvG9uPl'],
  ['dalaoyun', 'https://liu01.dalaoyunaff.com/#/?code=2t5G89x2'],
  ['guangsuyun', 'https://mdlky.gsyaff.com/#/?code=vEef8x6o'],
  ['muguang', 'https://varnexa.twilightaff.com/#/?code=hQ6chyv1'],
];

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
});

const out = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  for (const [id, url] of targets) {
    const p = await ctx.newPage();
    const expectedCode = (url.match(/code=([A-Za-z0-9]+)/) || [])[1] || '';
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });
      await p.waitForTimeout(6000);
      const step1 = await p.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('a,button,div[role="button"],span[role="button"]'));
        const reg = btns.find((el) => /注册|Register|Sign/i.test((el.textContent || '').trim()));
        if (reg && reg instanceof HTMLElement) reg.click();
        return {
          url: location.href,
          title: document.title,
          clicked: reg ? (reg.textContent || '').trim() : null,
          bodySnippet: (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 180),
        };
      });
      await p.waitForTimeout(3500);
      const after = await p.evaluate((code) => {
        const inputs = Array.from(document.querySelectorAll('input')).map((i) => ({
          name: i.name || i.id || i.placeholder || i.type,
          value: i.value || '',
        }));
        const body = (document.body?.innerText || '').replace(/\s+/g, ' ').trim();
        return {
          url: location.href,
          title: document.title,
          hasRegisterForm: /注册|邀请码|邮箱|Register/i.test(body),
          codeInUrl: Boolean(code && location.href.includes(code)),
          codeInInputs: inputs.some((x) => code && x.value.includes(code)),
          inputs: inputs.slice(0, 6),
        };
      }, expectedCode).catch(() => null);
      out.push({ id, originalUrl: url, expectedCode, step1, after });
    } catch (e) {
      out.push({ id, originalUrl: url, expectedCode, error: String(e.message || e).split('\n')[0] });
    }
    await p.close();
  }
  fs.writeFileSync(path.join(process.cwd(), 'reports', 'top6-register-check.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
} finally {
  await browser.close();
}
