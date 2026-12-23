import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/Personal projects/project/qrcode_mvp";
const OUT = path.join(ROOT, "out/real-demo/video/build/cards");
fs.mkdirSync(OUT, { recursive: true });

const shared = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1920px; height: 1080px; }
  body { display: grid; place-items: center; overflow: hidden; font-family: "Segoe UI", sans-serif; }
  .frame { position: absolute; inset: 56px; border: 1px solid var(--line); }
  .inner { text-align: center; display: flex; flex-direction: column; align-items: center; }
  .overline { font-size: 22px; letter-spacing: 0.42em; text-indent: 0.42em; color: var(--muted); font-weight: 600; text-transform: uppercase; }
  .wordmark { font-family: Georgia, "Times New Roman", serif; font-weight: 400; font-size: 168px; letter-spacing: -0.02em; margin: 34px 0 30px; }
  .rule { width: 120px; height: 1px; background: var(--line); margin-bottom: 34px; }
  .tagline { font-size: 34px; font-weight: 300; letter-spacing: 0.02em; color: var(--sub); }
  .footer { position: absolute; bottom: 190px; left: 0; right: 0; text-align: center; font-size: 21px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--muted); }
`;

const title = `<!doctype html><html><head><meta charset="utf-8"><style>
  :root { --line: #d3c6ac; --muted: #8a7a5c; --sub: #56604f; }
  ${shared}
  body { background: linear-gradient(158deg, #f9f5ec 0%, #f2ebdd 55%, #ece1cd 100%); }
  .wordmark { color: #1f2a22; }
</style></head><body>
  <div class="frame"></div>
  <div class="inner">
    <div class="overline">A real restaurant &middot; captured live</div>
    <div class="wordmark">Tablory</div>
    <div class="rule"></div>
    <div class="tagline">QR ordering, from first scan to live service</div>
  </div>
  <div class="footer">Copper &amp; Clove &middot; Jaipur &middot; 2026</div>
</body></html>`;

const end = `<!doctype html><html><head><meta charset="utf-8"><style>
  :root { --line: #2c3a32; --muted: #7d9186; --sub: #c9d4cd; }
  ${shared}
  body { background: radial-gradient(ellipse at 50% 42%, #141d18 0%, #0c1310 68%, #090e0b 100%); }
  .wordmark { color: #f4f1e8; }
  .footer { color: #7d9186; }
</style></head><body>
  <div class="frame"></div>
  <div class="inner">
    <div class="overline">Tablory</div>
    <div class="wordmark">Tablory</div>
    <div class="rule"></div>
    <div class="tagline">Real menus. Real orders. Real-time service.</div>
  </div>
  <div class="footer">Captured live at Copper &amp; Clove &middot; Jaipur</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

await page.setContent(title, { waitUntil: "load" });
await page.waitForTimeout(250);
await page.screenshot({ path: path.join(OUT, "title-card.png") });
console.log("wrote", path.join(OUT, "title-card.png"));

await page.setContent(end, { waitUntil: "load" });
await page.waitForTimeout(250);
await page.screenshot({ path: path.join(OUT, "end-card.png") });
console.log("wrote", path.join(OUT, "end-card.png"));

await browser.close();
process.exit(0);
