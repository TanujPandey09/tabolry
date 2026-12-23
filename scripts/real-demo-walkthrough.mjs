import { chromium } from "playwright";
import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.DEMO_BASE_URL || "http://localhost:3000";
const OUT = path.resolve("out/real-demo");
const SHOTS = path.join(OUT, "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });

const stamp = Date.now().toString().slice(-5);
const OWNER = {
  name: "Aarav Mehta",
  email: `aarav.copperleaf.${stamp}@gmail.com`,
  password: "CopperLeaf@2026",
};
const REST = {
  name: "The Copper Leaf",
  city: "Jaipur",
  phone: "+91 98290 12345",
  desc: "Modern North Indian kitchen & tandoor bar",
  upi: "thecopperleaf@okaxis",
};
const DISHES = [
  { name: "Tandoori Paneer Tikka", price: "380", category: "Starters", dietValue: "VEG" },
  { name: "Chicken Malai Tikka", price: "420", category: "Starters", dietValue: "NON_VEG" },
  { name: "Dal Makhani", price: "320", category: "Main Course", dietValue: "VEG" },
  { name: "Butter Chicken", price: "480", category: "Main Course", dietValue: "NON_VEG" },
  { name: "Garlic Naan", price: "90", category: "Breads", dietValue: "VEG" },
  { name: "Kesar Phirni", price: "160", category: "Beverages", dietValue: "VEG" },
];

const prisma = new PrismaClient();
const report = {
  startedAt: new Date().toISOString(),
  owner: { name: OWNER.name, email: OWNER.email },
  restaurant: REST.name,
  steps: [],
  screenshots: [],
  data: {},
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let shotIndex = 0;

async function snap(page, file, fullPage = true) {
  let lastErr;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await sleep(400);
      await page.screenshot({ path: file, fullPage, animations: "disabled", caret: "hide" });
      return file;
    } catch (e) {
      lastErr = e;
      await sleep(900);
    }
  }
  throw lastErr;
}

async function fillStableLoc(locator, value) {
  let ok = false;
  for (let i = 0; i < 6 && !ok; i++) {
    await locator.fill(value);
    await sleep(700);
    if ((await locator.inputValue()) === value) {
      await sleep(500);
      ok = (await locator.inputValue()) === value;
    }
  }
  if (!ok) throw new Error(`Could not stably fill input with "${value}"`);
}

async function fillStable(page, selector, value) {
  await fillStableLoc(page.locator(selector), value);
}

async function retryClick(clickFn, waitFn, label, attempts = 4) {
  for (let i = 1; i <= attempts; i++) {
    await clickFn();
    try {
      await waitFn();
      console.log(`  ${label}: advanced on attempt ${i}`);
      return;
    } catch {
      console.log(`  ${label}: attempt ${i} did not advance, retrying...`);
      await sleep(2500);
    }
  }
  throw new Error(`${label} failed after ${attempts} attempts`);
}

async function shot(page, name, { fullPage = true } = {}) {
  shotIndex += 1;
  const file = path.join(SHOTS, `${String(shotIndex).padStart(2, "0")}-${name}.png`);
  await snap(page, file, fullPage);
  report.screenshots.push(file);
  console.log("  [shot]", path.relative(process.cwd(), file));
  return file;
}

function step(name) {
  report.steps.push({ step: name, at: new Date().toISOString() });
  console.log("\nSTEP:", name);
}

function makeVerifyToken(userId, email) {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET missing (run with node --env-file=.env)");
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      eml: email.trim().toLowerCase(),
      exp: Date.now() + 24 * 60 * 60 * 1000,
      typ: "verify_email",
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

async function main() {
  step("Checking dev server");
  let up = false;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE}/register`);
      if (res.ok) { up = true; break; }
    } catch {}
    await sleep(3000);
  }
  if (!up) throw new Error(`Dev server not reachable at ${BASE}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  page.setDefaultNavigationTimeout(120000);
  page.on("pageerror", (e) => console.log("  [pageerror]", e.message));

  try {
    // 1. SIGNUP
    step(`Signup via /register as ${OWNER.email}`);
    await page.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#name");
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await sleep(1200);
    await fillStable(page, "#name", OWNER.name);
    await fillStable(page, "#email", OWNER.email);
    await fillStable(page, "#password", OWNER.password);
    await shot(page, "register-filled");
    await Promise.all([
      page.waitForURL(/\/verify-email/, { timeout: 120000 }),
      page.getByRole("button", { name: /start 14-day free trial/i }).click(),
    ]);
    await sleep(800);
    await shot(page, "verify-email-sent");

    // 2. EMAIL VERIFICATION (simulate the emailed link using the same HMAC token)
    step("Email verification via signed token (simulated inbox click)");
    const user = await prisma.user.findUnique({ where: { email: OWNER.email } });
    if (!user) throw new Error("Registered user not found in DB");
    report.data.userId = user.id;
    const token = makeVerifyToken(user.id, user.email);
    await page.goto(`${BASE}/api/auth/verify-email?token=${encodeURIComponent(token)}`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForURL(/\/login/, { timeout: 60000 });
    await page.waitForSelector("#email");
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await sleep(1200);
    await shot(page, "login-verified-banner");

    // 3. LOGIN
    step("Login with the new credentials");
    await fillStable(page, "#email", OWNER.email);
    await fillStable(page, "#password", OWNER.password);
    await Promise.all([
      page.waitForURL(/\/(dashboard|onboarding)/, { timeout: 120000 }),
      page.getByRole("button", { name: /^sign in$/i }).click(),
    ]);
    await sleep(1000);

    // 4. ONBOARDING
    step("Onboarding step 1 — restaurant essentials");
    await page.goto(`${BASE}/onboarding`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#ob-name", { timeout: 120000 });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await sleep(1200);
    await shot(page, "onboarding-step1-empty");
    await fillStable(page, "#ob-name", REST.name);
    await fillStable(page, "#ob-city", REST.city);
    await fillStable(page, "#ob-phone", REST.phone);
    await fillStable(page, "#ob-desc", REST.desc);
    await shot(page, "onboarding-step1-filled");
    await retryClick(
      () => page.getByRole("button", { name: /save & build menu/i }).click(),
      () => page.getByRole("button", { name: /continue to appearance/i }).waitFor({ timeout: 30000 }),
      "step1-save"
    );
    await sleep(600);

    step("Onboarding step 2 — menu (suggested categories + 6 dishes)");
    const suggestBtn = page.getByRole("button", { name: /add suggested categories/i });
    if (await suggestBtn.isVisible().catch(() => false)) {
      await suggestBtn.click();
    }
    const dishForm = page.locator("form").filter({ has: page.getByRole("button", { name: "Add Dish" }) });
    await dishForm.locator('input[placeholder*="Dish name"]').waitFor({ timeout: 60000 });
    await shot(page, "onboarding-step2-empty");
    for (let i = 0; i < DISHES.length; i++) {
      const d = DISHES[i];
      await fillStableLoc(dishForm.locator('input[placeholder*="Dish name"]'), d.name);
      await fillStableLoc(dishForm.locator('input[type="number"]'), d.price);
      await dishForm.locator("select").nth(0).selectOption({ label: d.category });
      await dishForm.locator("select").nth(1).selectOption(d.dietValue);
      await dishForm.getByRole("button", { name: "Add Dish" }).click();
      await page.getByText(`Added dishes (${i + 1})`).first().waitFor({ timeout: 45000 });
      await sleep(350);
    }
    await shot(page, "onboarding-step2-dishes-added");
    await page.getByRole("button", { name: /continue to appearance/i }).click();

    step("Onboarding step 3 — appearance");
    await page.getByText(/step 3: customize appearance/i).waitFor({ timeout: 60000 });
    await sleep(400);
    await shot(page, "onboarding-step3-appearance");
    const tableInput = page.getByPlaceholder(/table number/i);
    await retryClick(
      () => page.getByRole("button", { name: /save & continue/i }).click(),
      () => tableInput.waitFor({ timeout: 30000 }),
      "step3-save"
    );

    step("Onboarding step 4 — tables & QR");
    await tableInput.waitFor({ timeout: 60000 });
    for (let n = 1; n <= 6; n++) {
      await fillStableLoc(tableInput, String(n));
      await page.getByRole("button", { name: /add table qr/i }).click();
      await page.locator(`img[alt="Table ${n} QR"]`).waitFor({ timeout: 45000 });
      await sleep(250);
    }
    await fillStable(page, "#ob-upi", REST.upi);
    await sleep(400);
    await shot(page, "onboarding-step4-tables-qr");
    await retryClick(
      () => page.getByRole("button", { name: /review & publish/i }).click(),
      () => page.getByText(/step 5: review & publish/i).waitFor({ timeout: 30000 }),
      "step4-save"
    );

    step("Onboarding step 5 — review & publish");
    await page.getByText(/step 5: review & publish/i).waitFor({ timeout: 60000 });
    await sleep(400);
    await shot(page, "onboarding-step5-review");
    await retryClick(
      () => page.getByRole("button", { name: /publish digital menu/i }).click(),
      () => page.waitForURL(/\/dashboard/, { timeout: 90000 }),
      "publish"
    );
    await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
    await sleep(2500);
    const skipTour = page.getByRole("button", { name: /^skip$/i });
    if (await skipTour.isVisible().catch(() => false)) {
      await skipTour.click();
      console.log("  dismissed dashboard tour");
      await sleep(800);
    }
    await shot(page, "dashboard-overview");

    // 5. DASHBOARD WALKTHROUGH
    step("Dashboard pages walkthrough");
    const dashPages = [
      ["/dashboard/orders", "dashboard-live-orders"],
      ["/dashboard/menu", "dashboard-menu-management"],
      ["/dashboard/categories", "dashboard-menu-categories"],
      ["/dashboard/tables", "dashboard-tables-and-qr"],
      ["/dashboard/appearance", "dashboard-menu-appearance"],
      ["/dashboard/analytics", "dashboard-analytics"],
      ["/dashboard/profile", "dashboard-restaurant-profile"],
      ["/dashboard/billing", "dashboard-billing"],
      ["/dashboard/settings", "dashboard-settings"],
    ];
    for (const [route, name] of dashPages) {
      await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
      await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
      await sleep(1400);
      await shot(page, name);
    }

    // 6. GUEST SCAN -> ORDER FLOW
    step("Guest scan & order flow (mobile viewport)");
    const rest = await prisma.restaurant.findFirst({
      where: { name: REST.name },
      orderBy: { createdAt: "desc" },
    });
    if (!rest) throw new Error("Restaurant row not found");
    report.data.slug = rest.slug;
    const table1 = await prisma.restaurantTable.findFirst({
      where: { restaurantId: rest.id, tableNumber: "1" },
    });
    const qr = await prisma.qRCode.findFirst({ where: { tableId: table1.id } });
    if (!qr) throw new Error("QR code row not found for Table 1");
    report.data.tableToken = qr.token;

    const guestCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const guest = await guestCtx.newPage();
    guest.setDefaultTimeout(90000);
    guest.setDefaultNavigationTimeout(120000);

    // Warm public API routes so cold compilation does not show the unavailable fallback
    await fetch(`${BASE}/api/public/menu/${rest.slug}`).catch(() => {});
    await fetch(
      `${BASE}/api/public/table-session?slug=${encodeURIComponent(rest.slug)}&tableToken=${encodeURIComponent(qr.token)}`
    ).catch(() => {});

    await guest.goto(`${BASE}/menu/${rest.slug}/t/${qr.token}`, { waitUntil: "domcontentloaded" });
    let menuReady = false;
    for (let attempt = 1; attempt <= 4 && !menuReady; attempt++) {
      try {
        await guest.getByRole("button", { name: /^ADD$/i }).first().waitFor({ timeout: 40000 });
        menuReady = true;
      } catch {
        console.log(`  guest menu not ready (attempt ${attempt}), reloading...`);
        await guest.reload({ waitUntil: "domcontentloaded" });
        await sleep(3000);
      }
    }
    if (!menuReady) throw new Error("Guest menu did not load");
    await guest.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await sleep(1500);
    await shot(guest, "guest-menu-table1");

    const addButtons = guest.getByRole("button", { name: /^ADD$/i });
    await addButtons.first().click();
    await sleep(700);
    await shot(guest, "guest-cart-one-item", { fullPage: false });

    await addButtons.nth(1).click();
    await sleep(600);
    await guest.getByRole("button", { name: /view order/i }).click();
    await fillStableLoc(guest.getByPlaceholder("Guest name"), "Diya Sharma");
    await fillStableLoc(guest.getByPlaceholder("98765 43210"), "9829012345");
    await guest.getByRole("button", { name: /pay at counter/i }).click();
    await sleep(500);
    await shot(guest, "guest-checkout", { fullPage: false });

    let placed = false;
    for (let attempt = 1; attempt <= 4 && !placed; attempt++) {
      const [orderRes] = await Promise.all([
        guest.waitForResponse(
          (r) => r.url().includes("/api/public/orders") && r.request().method() === "POST",
          { timeout: 60000 }
        ),
        guest.getByRole("button", { name: /place order/i }).click(),
      ]);
      report.data.guestOrderApiStatus = orderRes.status();
      console.log(`  order API status (attempt ${attempt}):`, orderRes.status());
      if (orderRes.ok()) placed = true;
      else await sleep(3000);
    }
    if (!placed) console.log("  WARNING: order placement failed after retries (documented bug)");
    await guest.getByText(/Order ORD-\d+/i).first().waitFor({ timeout: 30000 }).catch(() => {});
    await sleep(1500);
    await shot(guest, "guest-order-placed", { fullPage: false });

    // 7. LIVE ORDER ON DASHBOARD
    step("Live order appears on dashboard");
    const order = await prisma.order.findFirst({
      where: { restaurantId: rest.id },
      orderBy: { createdAt: "desc" },
    });
    const session = await prisma.tableSession.findFirst({
      where: { restaurantId: rest.id, status: "ACTIVE" },
    });
    report.data.orderNumber = order?.orderNumber ?? null;
    report.data.orderTotal = order ? Number(order.totalAmount) : null;
    report.data.orderStatus = order?.status ?? null;
    report.data.activeTableSession = Boolean(session);
    report.data.menuItemCount = await prisma.menuItem.count({ where: { restaurantId: rest.id } });
    report.data.categoryCount = await prisma.category.count({ where: { restaurantId: rest.id } });
    report.data.tableCount = await prisma.restaurantTable.count({ where: { restaurantId: rest.id } });

    await page.goto(`${BASE}/dashboard/orders`, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await sleep(5000);
    await shot(page, "live-orders-with-real-order");

    await page.goto(`${BASE}/dashboard/tables`, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await sleep(3500);
    await shot(page, "dashboard-tables-and-qr-final");

    report.data.restaurantId = rest.id;
    report.completedAt = new Date().toISOString();
    report.ok = true;
  } catch (err) {
    report.ok = false;
    report.error = err instanceof Error ? err.message : String(err);
    console.error("\nFAILED:", report.error);
    try {
      await shot(page, "failure-state");
    } catch {}
    throw err;
  } finally {
    fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(report, null, 2));
    await browser.close().catch(() => {});
    await prisma.$disconnect().catch(() => {});
  }

  // HUMAN-READABLE REPORT
  const orderLine =
    report.data.orderNumber != null
      ? `#${report.data.orderNumber} - Rs.${report.data.orderTotal} - status ${report.data.orderStatus} (guest API HTTP ${report.data.guestOrderApiStatus})`
      : `FAILED - guest API HTTP ${report.data.guestOrderApiStatus} (see Known issues)`;
  const lines = [
    "# Real end-to-end walkthrough - Tablory",
    "",
    `- Completed: ${report.completedAt}`,
    `- Owner: ${OWNER.name} (${OWNER.email})`,
    `- Restaurant: ${REST.name} (${REST.city})`,
    `- Public menu: /menu/${report.data.slug}`,
    `- Menu: ${report.data.menuItemCount} dishes across ${report.data.categoryCount} categories`,
    `- Tables with QR: ${report.data.tableCount}`,
    `- Guest order: ${orderLine}`,
    `- Active table session: ${report.data.activeTableSession ? "YES" : "NO"}`,
    "",
    "## Known issues observed (real bugs)",
    "- `/api/restaurants` POST and `/api/public/orders` POST use Prisma interactive transactions with the default 5s timeout. On a cold dev server (Windows) the first call exceeds 5s and fails with `P2028 Transaction already closed` (HTTP 500). Clicking save/place-order again succeeds once warm. Fix: pass `{ timeout: 15000 }` to `prisma.$transaction`.",
    "",
    "## Screenshots",
    ...report.screenshots.map((s) => `- ${path.relative(OUT, s)}`),
    "",
    "## Steps",
    ...report.steps.map((s) => `- ${s.step}`),
  ];
  fs.writeFileSync(path.join(OUT, "REPORT.md"), lines.join("\n"));
  console.log("\nDONE. Report:", path.join(OUT, "REPORT.md"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
