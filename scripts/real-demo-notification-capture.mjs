import { chromium } from "playwright";
import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3000";
const OUT = path.resolve("out/real-demo/video/captures");
fs.mkdirSync(OUT, { recursive: true });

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
  if (!ok) throw new Error(`Could not stably fill "${value}"`);
}

async function snap(page, name, fullPage = false) {
  const file = path.join(OUT, `${name}.png`);
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await page.screenshot({ path: file, fullPage, animations: "disabled", caret: "hide" });
      console.log("  [shot]", name);
      return file;
    } catch (e) {
      await sleep(800);
    }
  }
  throw new Error(`screenshot failed: ${name}`);
}

const prisma = new PrismaClient();
async function withRetry(fn, tries = 5, waitMs = 2500) {
  let lastErr;
  for (let i = 1; i <= tries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      console.log(`  db attempt ${i} failed, retrying...`);
      await sleep(waitMs);
    }
  }
  throw lastErr;
}
const rest = await withRetry(() =>
  prisma.restaurant.findFirst({
    where: { name: "The Copper Leaf" },
    orderBy: { createdAt: "desc" },
  })
);
if (!rest) throw new Error("Restaurant not found");
const table1 = await withRetry(() =>
  prisma.restaurantTable.findFirst({
    where: { restaurantId: rest.id, tableNumber: "1" },
  })
);
const qr = await withRetry(() => prisma.qRCode.findFirst({ where: { tableId: table1.id } }));
if (!qr) throw new Error("Table 1 QR not found");
console.log("restaurant:", rest.slug, "| table 1 token:", qr.token.slice(0, 12) + "...");

const browser = await chromium.launch({ headless: true });
const result = { captures: [], orderNumber: null, orderTotal: null };
const log = (...a) => console.log(" ", ...a);

try {
  // -------- OWNER SIDE --------
  const ownerCtx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const owner = await ownerCtx.newPage();
  owner.setDefaultTimeout(60000);
  owner.setDefaultNavigationTimeout(90000);

  log("owner: open login");
  await owner.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await owner.waitForSelector("#email");
  log("owner: login page ready");
  await owner.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await sleep(1000);
  await fillStableLoc(owner.locator("#email"), OWNER.email);
  await fillStableLoc(owner.locator("#password"), OWNER.password);
  let loggedIn = false;
  for (let attempt = 1; attempt <= 3 && !loggedIn; attempt++) {
    log(`owner: sign in (attempt ${attempt})`);
    await owner.getByRole("button", { name: /^sign in$/i }).click();
    try {
      await owner.waitForURL(/\/dashboard/, { timeout: 90000 });
      loggedIn = true;
    } catch {
      log("owner: sign in did not navigate, retrying");
      await sleep(3000);
    }
  }
  if (!loggedIn) throw new Error("Owner login failed");
  log("owner: logged in, opening live orders");
  await owner.goto(`${BASE}/dashboard/orders`, { waitUntil: "domcontentloaded" });
  await owner.getByText("Live Service", { exact: false }).first().waitFor({ timeout: 60000 }).catch(() => {});
  await owner.getByRole("button", { name: /view notifications/i }).waitFor({ timeout: 30000 });
  await owner
    .waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, { timeout: 60000 })
    .catch(() => {});
  const skip = owner.getByRole("button", { name: /^skip$/i });
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
    await sleep(800);
  }
  await sleep(4000); // let notification provider finish initial fetch (marks old notifications known)
  result.captures.push(await snap(owner, "27-owner-orders-before"));
  log("owner: baseline captured");

  // -------- GUEST SIDE: place a new real order on Table 1 --------
  const guestCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const guest = await guestCtx.newPage();
  guest.setDefaultTimeout(60000);
  guest.setDefaultNavigationTimeout(90000);

  log("guest: warming public APIs");
  await fetch(`${BASE}/api/public/menu/${rest.slug}`).catch(() => {});
  await fetch(
    `${BASE}/api/public/table-session?slug=${encodeURIComponent(rest.slug)}&tableToken=${encodeURIComponent(qr.token)}`
  ).catch(() => {});

  log("guest: open table 1 menu");
  await guest.goto(`${BASE}/menu/${rest.slug}/t/${qr.token}`, { waitUntil: "domcontentloaded" });
  let menuReady = false;
  for (let attempt = 1; attempt <= 4 && !menuReady; attempt++) {
    try {
      await guest.getByRole("button", { name: /^ADD$/i }).first().waitFor({ timeout: 30000 });
      menuReady = true;
      log(`guest: menu ready (attempt ${attempt})`);
    } catch {
      log(`guest: menu not ready (attempt ${attempt}), reloading`);
      await snap(guest, `debug-guest-menu-attempt-${attempt}`);
      await guest.reload({ waitUntil: "domcontentloaded" });
      await sleep(3000);
    }
  }
  if (!menuReady) throw new Error("Guest menu did not load");
  await sleep(1500);

  const addButtons = guest.getByRole("button", { name: /^ADD$/i });
  const viewOrder = guest.getByRole("button", { name: /view order/i });
  async function addUntilCartVisible() {
    for (let attempt = 1; attempt <= 6; attempt++) {
      await addButtons.first().click().catch(() => {});
      await sleep(2500);
      if (await viewOrder.isVisible().catch(() => false)) {
        log(`guest: cart visible after add attempt ${attempt}`);
        return;
      }
      log(`guest: cart not visible yet (attempt ${attempt}), retrying add`);
    }
    await snap(guest, "debug-cart-missing");
    throw new Error("Cart bar did not appear");
  }
  log("guest: add dish 1");
  await addUntilCartVisible();
  await sleep(1200);
  log("guest: add dish 2");
  await addButtons.first().click().catch(() => {});
  await sleep(2000);
  log("guest: open cart");
  await viewOrder.click();
  await guest.getByRole("button", { name: /place order/i }).waitFor({ timeout: 45000 });
  await sleep(2500); // let the active session finish loading its previous rounds
  log("guest: checkout form");
  const tel = guest.locator('input[type="tel"]');
  const hasContactInputs = await tel.isVisible().catch(() => false);
  if (hasContactInputs) {
    log("guest: round 1 contact inputs present");
    try {
      await fillStableLoc(guest.getByPlaceholder("Guest name"), "Rohan Verma");
      await fillStableLoc(tel, "9829012345");
    } catch {
      log("guest: contact inputs vanished mid-fill (session load race) — continuing");
    }
  } else {
    log("guest: round 2 banner detected — using active table session contact");
  }
  const payCounter = guest.getByRole("button", { name: /pay at counter/i });
  if (await payCounter.isVisible().catch(() => false)) {
    await payCounter.click();
    await sleep(500);
  }

  let placed = false;
  for (let attempt = 1; attempt <= 4 && !placed; attempt++) {
    const [orderRes] = await Promise.all([
      guest.waitForResponse(
        (r) => r.url().includes("/api/public/orders") && r.request().method() === "POST",
        { timeout: 60000 }
      ),
      guest.getByRole("button", { name: /place order/i }).click(),
    ]);
    console.log(`  guest order API (attempt ${attempt}):`, orderRes.status());
    if (orderRes.ok()) placed = true;
    else await sleep(3000);
  }
  if (!placed) throw new Error("Guest order placement failed after retries");
  await guest.getByText(/Order ORD-\d+/i).first().waitFor({ timeout: 30000 }).catch(() => {});
  const placedText = await guest
    .getByText(/Order ORD-\d+/i)
    .first()
    .textContent()
    .catch(() => null);
  result.guestConfirmation = placedText;
  await sleep(1200);
  result.captures.push(await snap(guest, "28-guest-second-order-placed"));
  const latestOrder = await withRetry(() =>
    prisma.order.findFirst({ where: { restaurantId: rest.id }, orderBy: { createdAt: "desc" } })
  );
  if (latestOrder) {
    result.orderNumber = latestOrder.orderNumber;
    result.orderTotal = Number(latestOrder.totalAmount);
    console.log("  latest order:", latestOrder.orderNumber, "Rs.", latestOrder.totalAmount);
  }

  // -------- OWNER SIDE: wait for the real notification toast --------
  console.log("  waiting for owner desk-bell notification (15s poll)...");
  const toast = owner.getByText(/New Order from Table 1/i).first();
  await toast.waitFor({ timeout: 45000 });
  await snap(owner, "29-owner-new-order-toast");
  result.captures.push(path.join(OUT, "29-owner-new-order-toast.png"));

  await owner.getByRole("button", { name: /view notifications/i }).click();
  const dialog = owner.getByRole("dialog", { name: /live restaurant notifications/i });
  await dialog.waitFor({ timeout: 15000 });
  await sleep(1000);
  result.captures.push(await snap(owner, "30-owner-notification-panel"));
  console.log(
    "  notification panel text:",
    (await dialog.textContent().catch(() => ""))?.replace(/\s+/g, " ").slice(0, 240)
  );

  await owner.getByRole("button", { name: /close notifications/i }).click().catch(() => {});
  await owner.goto(`${BASE}/dashboard/orders`, { waitUntil: "domcontentloaded" });
  await owner
    .waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, { timeout: 60000 })
    .catch(() => {});
  if (result.orderNumber) {
    await owner
      .getByText(result.orderNumber, { exact: false })
      .first()
      .waitFor({ timeout: 45000 })
      .catch(() => {});
  }
  await sleep(2500);
  result.captures.push(await snap(owner, "31-owner-live-orders-updated"));
} finally {
  fs.writeFileSync(path.join(OUT, "capture-log.json"), JSON.stringify(result, null, 2));
  await browser.close().catch(() => {});
  await prisma.$disconnect().catch(() => {});
}

console.log("DONE", JSON.stringify(result, null, 2));
process.exit(0);
