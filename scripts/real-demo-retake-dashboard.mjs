import { chromium } from "playwright";
import path from "node:path";

const BASE = "http://localhost:3000";
const OUT = path.resolve("out/real-demo/screenshots");
const OWNER = { email: "aarav.copperleaf.86998@gmail.com", password: "CopperLeaf@2026" };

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
    console.log("dismissed tour");
    await sleep(800);
  }

  const pages = [
    ["/dashboard", "11-dashboard-overview"],
    ["/dashboard/orders", "12-dashboard-live-orders"],
    ["/dashboard/menu", "13-dashboard-menu-management"],
    ["/dashboard/categories", "14-dashboard-menu-categories"],
    ["/dashboard/tables", "15-dashboard-tables-and-qr"],
    ["/dashboard/appearance", "16-dashboard-menu-appearance"],
    ["/dashboard/analytics", "17-dashboard-analytics"],
    ["/dashboard/profile", "18-dashboard-restaurant-profile"],
    ["/dashboard/billing", "19-dashboard-billing"],
    ["/dashboard/settings", "20-dashboard-settings"],
  ];
  for (const [route, name] of pages) {
    await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    await waitLoaded();
    await snap(page, path.join(OUT, `${name}.png`));
    console.log("retook", name);
  }

  await page.goto(`${BASE}/dashboard/orders`, { waitUntil: "domcontentloaded" });
  await waitLoaded();
  await page.getByText("ORD-101", { exact: false }).first().waitFor({ timeout: 60000 }).catch(() => {});
  await sleep(2500);
  await snap(page, path.join(OUT, "25-live-orders-with-real-order.png"));
  console.log("retook 25-live-orders-with-real-order");

  await page.goto(`${BASE}/dashboard/tables`, { waitUntil: "domcontentloaded" });
  await waitLoaded();
  await page.getByText(/Table 1/i).first().waitFor({ timeout: 60000 }).catch(() => {});
  await sleep(2500);
  await snap(page, path.join(OUT, "26-dashboard-tables-and-qr-final.png"));
  console.log("retook 26-dashboard-tables-and-qr-final");
} finally {
  await browser.close();
}
