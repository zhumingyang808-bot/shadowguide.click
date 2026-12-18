import { chromium } from 'playwright-core';

const brands = [
  { id: 'kuaili', name: '快狸', url: 'https://aolaiyun01.kuailiaff.com/#/?code=OYKzjZdm', timeoutMs: 40000 },
  { id: 'jilianyun', name: '极连云', url: 'https://haozevpn02.jlyvipaff.com/#/?code=PeduYWnr', timeoutMs: 30000 },
  { id: 'guangnianti', name: '光年梯', url: 'https://1579.gntaff.com/#/?code=PzvG9uPl', timeoutMs: 30000 },
  { id: 'dalaoyun', name: '大佬云', url: 'https://liu01.dalaoyunaff.com/#/?code=2t5G89x2', timeoutMs: 30000 },
  { id: 'guangsuyun', name: '光速云', url: 'https://mdlky.gsyaff.com/#/?code=vEef8x6o', timeoutMs: 30000 },
  { id: 'muguang', name: '暮光加速', url: 'https://varnexa.twilightaff.com/#/?code=hQ6chyv1', timeoutMs: 30000 },
];

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
});

const results = [];

try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });

  for (const b of brands) {
    const page = await ctx.newPage();
    const record = {
      id: b.id,
      name: b.name,
      originalUrl: b.url,
      initialHttpStatus: null,
      routeCheckTitle: null,
      autoRedirected: false,
      finalUrl: null,
      finalDomain: null,
      isBlankPage: true,
      registerPageLoaded: false,
      inviteCodeInUrl: false,
      inviteCodePrefilled: false,
      observedNote: '',
    };

    try {
      const resp = await page.goto(b.url, { waitUntil: 'domcontentloaded', timeout: b.timeoutMs });
      record.initialHttpStatus = resp ? resp.status() : null;
      await page.waitForTimeout(2500);
      record.routeCheckTitle = (await page.title()).trim();

      // Wait for any automatic redirect (e.g., line-check page jumping to register/login)
      await page.waitForTimeout(5500);

      // Re-query page after potential navigation
      let currentUrl = page.url();
      if (currentUrl !== b.url) record.autoRedirected = true;

      // Look for register/signup links/buttons if still on line-check page
      const regClicked = await page.evaluate(() => {
        const candidates = Array.from(document.querySelectorAll('a, button'));
        const target = candidates.find((el) => /注册|立即加入|进入|官网|线路|Register|Sign/i.test(el.textContent || ''));
        if (target && target instanceof HTMLElement) {
          target.click();
          return target.textContent?.trim() || 'clicked';
        }
        return null;
      }).catch(() => null);

      if (regClicked) {
        await page.waitForTimeout(5000);
        currentUrl = page.url();
        record.observedNote += `点击入口(${regClicked}); `;
      }

      record.finalUrl = currentUrl;
      try {
        record.finalDomain = new URL(currentUrl).hostname;
      } catch {
        record.finalDomain = null;
      }

      const domInfo = await page.evaluate(() => {
        const text = (document.body?.innerText || '').trim();
        const inputs = Array.from(document.querySelectorAll('input')).map((i) => ({
          name: i.name || i.id || i.placeholder || '',
          val: i.value || '',
        }));
        const hasRegisterText = /注册|邀请码|邮箱|密码|Register|Invite/i.test(text);
        const prefilled = inputs.some((i) => i.val.length >= 6 && /code|invite|邀请/i.test(i.name));
        return { textLen: text.length, hasRegisterText, prefilled, sampleInputs: inputs.slice(0, 6) };
      }).catch(() => ({ textLen: 0, hasRegisterText: false, prefilled: false, sampleInputs: [] }));

      record.isBlankPage = domInfo.textLen < 20;
      record.registerPageLoaded = domInfo.hasRegisterText;
      const codeMatch = b.url.match(/code=([A-Za-z0-9]+)/);
      const expectedCode = codeMatch ? codeMatch[1] : '';
      record.inviteCodeInUrl = Boolean(expectedCode && currentUrl.includes(expectedCode));
      record.inviteCodePrefilled = domInfo.prefilled || Boolean(expectedCode && (await page.content().catch(() => '')).includes(expectedCode));
    } catch (err) {
      record.observedNote += `访问受限/超时: ${String(err.message || err).split('\n')[0]}`;
    }
    results.push(record);
    console.log(JSON.stringify(record));
    await page.close();
  }
  await ctx.close();
} finally {
  await browser.close();
}
