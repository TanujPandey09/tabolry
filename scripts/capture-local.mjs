import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const phase = process.argv[2] || 'before';
const url = process.argv[3] || 'http://localhost:3000/';
const outDir = path.resolve(`.visual-qa/${phase}`);
await fs.mkdir(outDir, { recursive: true });

const viewports = [
  { label: '1920x1080', width: 1920, height: 1080 },
  { label: '1440x900', width: 1440, height: 900 },
  { label: '1366x768', width: 1366, height: 768 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '360x800', width: 360, height: 800 },
];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'light' });
const report = { url, phase, screenshots: [], errors: [] };

for (const vp of viewports) {
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') report.errors.push(`${vp.label}: console: ${msg.text().slice(0,240)}`);
  });
  page.on('pageerror', (err) => report.errors.push(`${vp.label}: pageerror: ${String(err.message).slice(0,240)}`));
  try {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(1000);
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let i = 0;
        const step = () => {
          window.scrollBy(0, Math.max(500, window.innerHeight * 0.9));
          i += 1;
          if (i > 40 || window.scrollY + window.innerHeight >= document.body.scrollHeight - 20) {
            window.scrollTo(0, 0);
            resolve();
          } else setTimeout(step, 90);
        };
        step();
      });
    });
    await page.waitForTimeout(700);
    const file = path.join(outDir, `landing-${vp.label}.png`);
    await page.screenshot({ path: file, fullPage: true, timeout: 60000 });
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      brokenImages: Array.from(document.images).filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.currentSrc || img.src),
    }));
    report.screenshots.push({ ...vp, file: path.basename(file), ...metrics });
    console.log(`captured ${phase} ${vp.label}`);
  } catch (err) {
    report.errors.push(`${vp.label}: ${String(err?.message || err).slice(0,300)}`);
  } finally {
    await page.close();
  }
}

await browser.close();
await fs.writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
console.log(`saved ${outDir}/report.json`);
