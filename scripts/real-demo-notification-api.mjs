import { chromium } from "playwright";
import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3000";
const OUT = path.resolve("out/real-demo/video/captures");
fs.mkdirSync(OUT, { recursive: true });

const OWNER = { email: "aarav.copperleaf.86998@gmail.com", password: "CopperLeaf@2026" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(" ", ...a);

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
  if (!ok) throw new Error(`Could not stably fill "${value}"`);
}

async function snap(page, name) {
  const file = path.join(OUT, `${name}.png`);
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await page.screenshot({ path: file, fullPage: false, animations: "disabled", caret: "hide" });
      console.log("  [shot]", name);
      return file;
    } catch {
      await sleep(800);
    }
  }
  throw new Error(`screenshot failed: ${name}`);
}

const prisma = new PrismaClient();
async function withRetry(fn, tries = 5, waitMs = 2000) {
  let lastErr;
  for (let i = 1; i <= tries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      await sleep(waitMs);
    }
  }
  throw lastErr;
}

const rest = await withRetry(() => prisma.restaurant.findFirst({ where: { slug: "the-copper-leaf" } }));
const table1 = await withRetry(() =>
  prisma.restaurantTable.findFirst({ where: { restaurantId: rest.id, tableNumber: "1" } })
);
const qr = await withRetry(() => prisma.qRCode.findFirst({ where: { tableId: table1.id } }));
const menu = await withRetry(() =>
  prisma.menuItem.findMany({
    where: { restaurantId: rest.id, name: { in: ["Butter Chicken", "Garlic Naan"] } },
    select: { id: true, name: true, price: true },
  })
);
console.log("menu items:", JSON.stringify(menu));
if (!qr || menu.length === 0) throw new Error("Missing QR or menu items");

const browser = await chromium.launch({ headless: true });
const result = { captures: [], orderNumber: null, orderTotal: null };

try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    serviceWorkers: "block",
  });
  const owner = await ctx.newPage();
  owner.setDefaultTimeout(60000);
  owner.setDefaultNavigationTimeout(90000);

  log("owner: login");
  await owner.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await owner.waitForSelector("#email");
  await owner.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await sleep(1000);
  await fillStableLoc(owner.locator("#email"), OWNER.email);
  await fillStableLoc(owner.locator("#password"), OWNER.password);
  let loggedIn = false;
  for (let attempt = 1; attempt <= 3 && !loggedIn; attempt++) {
    await owner.getByRole("button", { name: /^sign in$/i }).click();
    try {
      await owner.waitForURL(/\/dashboard/, { timeout: 90000 });
      loggedIn = true;
    } catch {
      await sleep(3000);
    }
  }
  if (!loggedIn) throw new Error("Owner login failed");

  log("owner: open live orders");
  for (let attempt = 1; attempt <= 3; attempt++) {
    await owner.goto(`${BASE}/dashboard/orders`, { waitUntil: "domcontentloaded" });
    await owner
      .waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, { timeout: 60000 })
      .catch(() => {});
    const offline = await owner.getByText(/currently offline/i).isVisible().catch(() => false);
    const liveService = await owner.getByText("Live Service", { exact: false }).first().isVisible().catch(() => false);
    log(`owner orders attempt ${attempt}: offline=${offline} live=${liveService}`);
    if (!offline && liveService) break;
    await sleep(3000);
  }
  const skip = owner.getByRole("button", { name: /^skip$/i });
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
    await sleep(800);
  }
  await sleep(4000);
  result.captures.push(await snap(owner, "27-owner-orders-before"));
  log("owner: baseline captured");

  // Real order through the same public API the guest UI calls
  const sessionRes = await fetch(
    `${BASE}/api/public/table-session?slug=${rest.slug}&tableToken=${encodeURIComponent(qr.token)}`
  );
  const sessionJson = await sessionRes.json().catch(() => ({}));
  const sessionToken = sessionJson?.sessionToken || sessionJson?.session?.sessionToken || null;
  log("table session token present:", Boolean(sessionToken));

  const payload = {
    restaurantSlug: rest.slug,
    tableToken: qr.token,
    sessionToken,
    idempotencyKey: `ord_${crypto.randomUUID()}`,
    orderType: "DINE_IN",
    paymentMethod: "CASH_AT_COUNTER",
    customerName: "Rohan Verma",
    customerPhone: "9829012345",
    items: menu.map((m) => ({ menuItemId: m.id, quantity: 1 })),
  };
  let orderJson = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(`${BASE}/api/public/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    console.log(`  order API (attempt ${attempt}):`, res.status, data?.error || "");
    if (res.ok) {
      orderJson = data;
      break;
    }
    await sleep(3000);
  }
  if (!orderJson) throw new Error("Order API failed");
  result.orderNumber = orderJson.order.orderNumber;
  result.orderTotal = Number(orderJson.order.totalAmount);
  log("order placed:", result.orderNumber, "Rs.", result.orderTotal);

  log("owner: waiting for desk-bell toast (15s poll)");
  await owner.getByText(/New Order from Table 1/i).first().waitFor({ timeout: 45000 });
  result.captures.push(await snap(owner, "29-owner-new-order-toast"));

  await owner.getByRole("button", { name: /view notifications/i }).click();
  const dialog = owner.getByRole("dialog", { name: /live restaurant notifications/i });
  await dialog.waitFor({ timeout: 15000 });
  await sleep(1200);
  result.captures.push(await snap(owner, "30-owner-notification-panel"));
  log("panel:", (await dialog.textContent().catch(() => ""))?.replace(/\s+/g, " ").slice(0, 200));

  await owner.getByRole("button", { name: /close notifications/i }).click().catch(() => {});
  await owner.goto(`${BASE}/dashboard/orders`, { waitUntil: "domcontentloaded" });
  await owner
    .waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, { timeout: 60000 })
    .catch(() => {});
  await owner
    .getByText(result.orderNumber, { exact: false })
    .first()
    .waitFor({ timeout: 45000 })
    .catch(() => {});
  await sleep(2500);
  result.captures.push(await snap(owner, "31-owner-live-orders-updated"));
} finally {
  fs.writeFileSync(path.join(OUT, "capture-log.json"), JSON.stringify(result, null, 2));
  await browser.close().catch(() => {});
  await prisma.$disconnect().catch(() => {});
}

console.log("DONE", JSON.stringify(result, null, 2));
process.exit(0);
