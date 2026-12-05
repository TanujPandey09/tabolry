import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const outDir = path.resolve('.visual-qa/references');
await fs.mkdir(outDir, { recursive: true });

const sites = [
  { name: 'sunday', url: 'https://sundayapp.com/' },
  { name: 'meandu', url: 'https://www.meandu.com/' },
  { name: 'qlub', url: 'https://qlub.io/us/en/digital-menu' },
  { name: 'square', url: 'https://squareup.com/us/en/restaurants' },
  { name: 'attio', url: 'https://attio.com/' },
  { name: 'mercury', url: 'https://mercury.com/' },
  { name: 'lokand', url: 'https://lokand.com/' },
];

const viewports = [
  { label: 'desktop', width: 1440, height: 900 },
  { label: 'mobile', width: 390, height: 844 },
];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ colorScheme: 'light', locale: 'en-US' });

const results = [];
for (const site of sites) {
  const siteResult = { ...site, ok: false, error: null, metrics: {}, screenshots: [] };
  for (const vp of viewports) {
    const page = await context.newPage();
    await page.setViewportSize({ width: vp.width, height: vp.height });
    try {
      await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(1500);
      // dismiss common cookie banners lightly
      for (const text of ['Accept all', 'Accept', 'I agree', 'Got it', 'Allow all']) {
        const btn = page.locator(`button:has-text("${text}")`).first();
        if (await btn.isVisible().catch(() => false)) { await btn.click({ timeout: 1000 }).catch(() => {}); break; }
      }
      await page.waitForTimeout(500);
      // scroll through to load lazy content
      await page.evaluate(async () => {
        await new Promise((resolve) => {
          let total = 0;
          const step = () => {
            window.scrollBy(0, Math.max(400, window.innerHeight * 0.85));
            total += 1;
            if (total > 18 || window.scrollY + window.innerHeight >= document.body.scrollHeight - 20) {
              window.scrollTo(0, 0);
              resolve();
            } else {
              setTimeout(step, 180);
            }
          };
          step();
        });
      });
      await page.waitForTimeout(800);
      const file = path.join(outDir, `${site.name}-${vp.label}.png`);
      await page.screenshot({ path: file, fullPage: true, timeout: 60000 });
      siteResult.screenshots.push(path.basename(file));

      if (vp.label === 'desktop') {
        const metrics = await page.evaluate(() => {
          const px = (v) => v ? Math.round(v) : null;
          const style = (el) => el ? getComputedStyle(el) : null;
          const rect = (el) => el ? el.getBoundingClientRect() : null;
          const h1 = document.querySelector('h1');
          const h2 = document.querySelector('h2');
          const nav = document.querySelector('nav') || document.querySelector('header');
          const section = document.querySelector('main section, section, main > div');
          const btn = document.querySelector('a[class*="btn"], button[class*="btn"], a.button, button, a[class*="Button"]');
          const container = Array.from(document.querySelectorAll('div,section,main')).map(el => {
            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            const maxW = parseFloat(s.maxWidth);
            return { w: r.width, maxW: isFinite(maxW) ? maxW : null, pl: parseFloat(s.paddingLeft), pr: parseFloat(s.paddingRight) };
          }).filter(x => x.maxW && x.maxW >= 900 && x.maxW <= 1600).sort((a,b)=>b.maxW-a.maxW)[0] || null;
          const h1s = style(h1); const h1r = rect(h1);
          const h2s = style(h2); const navs = style(nav); const navr = rect(nav);
          const secs = style(section); const secr = rect(section);
          const btns = style(btn); const btnr = rect(btn);
          const bodyS = getComputedStyle(document.body);
          return {
            title: document.title,
            viewport: { w: window.innerWidth, h: window.innerHeight },
            bodyFont: bodyS.fontFamily,
            bodyColor: bodyS.color,
            bodyBg: bodyS.backgroundColor,
            h1: h1 ? { text: h1.textContent.trim().slice(0,120), font: h1s.fontFamily, size: h1s.fontSize, weight: h1s.fontWeight, lineHeight: h1s.lineHeight, letterSpacing: h1s.letterSpacing, color: h1s.color, width: px(h1r.width) } : null,
            h2: h2 ? { text: h2.textContent.trim().slice(0,120), font: h2s.fontFamily, size: h2s.fontSize, weight: h2s.fontWeight, lineHeight: h2s.lineHeight, letterSpacing: h2s.letterSpacing } : null,
            nav: nav ? { height: px(navr.height), font: navs.fontFamily, fontSize: navs.fontSize, position: navs.position } : null,
            firstSection: section ? { height: px(secr.height), paddingTop: secs.paddingTop, paddingBottom: secs.paddingBottom, background: secs.backgroundColor } : null,
            button: btn ? { text: (btn.textContent||'').trim().slice(0,40), fontSize: btns.fontSize, weight: btns.fontWeight, radius: btns.borderRadius, height: px(btnr.height), padding: btns.padding } : null,
            container,
          };
        });
        siteResult.metrics = metrics;
      }
      siteResult.ok = true;
    } catch (err) {
      siteResult.error = String(err?.message || err).slice(0, 300);
    } finally {
      await page.close();
    }
  }
  results.push(siteResult);
  console.log(`${site.name}: ${siteResult.ok ? 'ok' : 'fail'} ${siteResult.error || ''}`);
}

await browser.close();
await fs.writeFile(path.join(outDir, 'metrics.json'), JSON.stringify(results, null, 2));
console.log('saved metrics.json');
