/**
 * Reusable Playwright Visual QA & Reference Screenshot Script
 *
 * Usage:
 *   node scripts/visual-audit.mjs --mode=local --url=http://localhost:3000 --out=.visual-qa/after
 *   node scripts/visual-audit.mjs --mode=refs --out=.visual-qa/refs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...rest] = arg.replace(/^--/, "").split("=");
    return [k, rest.join("=") || "true"];
  })
);

const mode = args.mode || "local";
const outDir = path.resolve(args.out || ".visual-qa/local");
fs.mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "390x844", width: 390, height: 844 },
  { name: "360x800", width: 360, height: 800 },
];

const REFERENCE_SITES = [
  { key: "sunday", url: "https://sundayapp.com/" },
  { key: "meandu", url: "https://www.meandu.com/" },
  { key: "square-restaurants", url: "https://squareup.com/us/en/restaurants" },
  { key: "toast", url: "https://pos.toasttab.com/" },
  { key: "lightspeed", url: "https://www.lightspeedhq.com/" },
  { key: "attio", url: "https://attio.com/" },
  { key: "linear", url: "https://linear.app/" },
  { key: "stripe", url: "https://stripe.com/" },
  { key: "mercury", url: "https://mercury.com/" },
  { key: "intercom", url: "https://www.intercom.com/" },
  { key: "shopify", url: "https://www.shopify.com/" },
  { key: "raycast", url: "https://www.raycast.com/" },
];

async function runLocalAudit(targetUrl) {
  const browser = await chromium.launch({ headless: true });
  const results = [];

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    try {
      await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForTimeout(800);

      const metrics = await page.evaluate(() => {
        const scrollWidth = document.documentElement.scrollWidth;
        const innerWidth = window.innerWidth;
        const h1 = document.querySelector("h1");
        const h1Style = h1 ? window.getComputedStyle(h1) : null;
        const bodyStyle = window.getComputedStyle(document.body);
        const brokenImages = Array.from(document.querySelectorAll("img"))
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute("src"));

        return {
          overflowX: scrollWidth > innerWidth,
          scrollWidth,
          innerWidth,
          scrollHeight: document.documentElement.scrollHeight,
          h1Text: h1?.textContent?.trim() || null,
          h1FontSize: h1Style?.fontSize || null,
          bodyFontSize: bodyStyle.fontSize,
          brokenImages,
        };
      });

      const foldPath = path.join(outDir, `tablory-${vp.name}-fold.png`);
      await page.screenshot({ path: foldPath, fullPage: false });

      if (vp.name === "1440x900" || vp.name === "390x844") {
        const fullPath = path.join(outDir, `tablory-${vp.name}-full.png`);
        await page.screenshot({ path: fullPath, fullPage: true });
      }

      results.push({ viewport: vp.name, ...metrics, consoleErrors, foldPath });
      console.log(
        `[OK] ${vp.name} | overflow=${metrics.overflowX} | h1=${metrics.h1FontSize} | brokenImgs=${metrics.brokenImages.length} | consoleErrs=${consoleErrors.length}`
      );
    } catch (err) {
      results.push({ viewport: vp.name, error: String(err) });
      console.error(`[ERR] ${vp.name}:`, err instanceof Error ? err.message : err);
    } finally {
      await context.close();
    }
  }

  await browser.close();
  fs.writeFileSync(
    path.join(outDir, "report.json"),
    JSON.stringify(results, null, 2)
  );
}

async function runRefsAudit() {
  const browser = await chromium.launch({ headless: true });
  const results = [];

  for (const site of REFERENCE_SITES) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    try {
      await page.goto(site.url, { waitUntil: "domcontentloaded", timeout: 25000 });
      await page.waitForTimeout(2500);
      const outPath = path.join(outDir, `ref-${site.key}-1440.png`);
      await page.screenshot({ path: outPath, fullPage: false });
      const title = await page.title();
      results.push({ key: site.key, url: site.url, title, outPath });
      console.log(`[REF OK] ${site.key} -> ${title}`);
    } catch (err) {
      results.push({ key: site.key, url: site.url, error: String(err) });
      console.error(`[REF ERR] ${site.key}:`, err instanceof Error ? err.message : err);
    } finally {
      await context.close();
    }
  }

  await browser.close();
  fs.writeFileSync(
    path.join(outDir, "refs-report.json"),
    JSON.stringify(results, null, 2)
  );
}

if (mode === "refs") {
  await runRefsAudit();
} else {
  await runLocalAudit(args.url || "http://localhost:3000");
}
