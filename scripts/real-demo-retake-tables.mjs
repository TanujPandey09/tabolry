import { chromium } from "playwright";
import path from "node:path";

const BASE = "http://localhost:3000";
const OUT = path.resolve("out/real-demo/screenshots");
const OWNER = { email: "aarav.copperleaf.35640@gmail.com", password: "CopperLeaf@2026" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fillStableLoc(locator, value) {
  let ok = false;
  for (let i = 0; i < 6 && !ok; i++) {
    await locator.fill(value);
    await sleep(600);
    if ((await locator.inputValue()) === value) {
      await sleep(400);
      ok = (await locator.inputValue()) === value;
    }
  }
  if (!ok) throw new Error(`Could not stably fill input with "${value}"`);
}

async function snap(page, file) {
  let lastErr;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await page.screenshot({ path: file, fullPage: true, animations: "disabled", caret: "hide" });
      return;
    } catch (e) {
      lastErr = e;
      await sleep(800);
    }
  }
  throw lastErr;
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
const page = await ctx.newPage();
page.setDefaultTimeout(90000);
page.setDefaultNavigationTimeout(120000);

try {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#email");
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await sleep(1000);
  await fillStableLoc(page.locator("#email"), OWNER.email);
  await fillStableLoc(page.locator("#password"), OWNER.password);
  await Promise.all([
    page.waitForURL(/\/dashboard/, { timeout: 120000 }),
    page.getByRole("button", { name: /^sign in$/i }).click(),
  ]);

  async function waitLoaded() {
    await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
    await page
      .waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, { timeout: 60000 })
      .catch(() => {});
    await sleep(1500);
  }

  await waitLoaded();
  const skip = page.getByRole("button", { name: /^skip$/i });
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
    await sleep(800);
  }

  for (let attempt = 1; attempt <= 4; attempt++) {
    await page.goto(`${BASE}/dashboard/tables`, { waitUntil: "domcontentloaded" });
    await waitLoaded();
    const offline = await page.getByText(/currently offline/i).isVisible().catch(() => false);
    const table1 = await page.getByText(/Table 1/i).first().isVisible().catch(() => false);
    console.log(`attempt ${attempt}: offline=${offline} table1=${table1}`);
    if (!offline && table1) break;
    await sleep(2500);
  }

  const offline = await page.getByText(/currently offline/i).isVisible().catch(() => false);
  if (offline) throw new Error("Still showing offline fallback after retries");

  await sleep(2500);
  await snap(page, path.join(OUT, "26-dashboard-tables-and-qr-final.png"));
  console.log("retook 26-dashboard-tables-and-qr-final");
} finally {
  await browser.close();
}
