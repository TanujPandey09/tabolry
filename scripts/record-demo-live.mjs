import { chromium } from "playwright";
import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.DEMO_BASE_URL || "http://localhost:3000";
const LIVE = path.resolve("out/real-demo/video/live");
const RAW = path.join(LIVE, "raw");
const STATE = path.join(LIVE, "state");
const ACCOUNT_FILE = path.join(LIVE, "account.json");
const TIMINGS_FILE = path.join(LIVE, "timings.json");
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(STATE, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(" ", ...a);

const stamp = Date.now().toString().slice(-5);
const NAME = "Aarav Mehta";
const EMAIL = `aarav.kitchen.${stamp}@gmail.com`;
const PASSWORD = "CopperLeaf@2026";
const REST = {
  name: "Copper & Clove",
  city: "Jaipur",
  phone: "+91 98290 44556",
  desc: "Modern North Indian kitchen & tandoor bar",
  upi: "copperclove@okaxis",
  tagline:
    "Wood-fired North Indian classics, served with a little smoke and a lot of soul.",
};
const DISHES = [
  { name: "Tandoori Paneer Tikka", price: "380", category: "Starters", diet: "VEG" },
  { name: "Butter Chicken", price: "480", category: "Main Course", diet: "NON_VEG" },
  { name: "Garlic Naan", price: "90", category: "Breads", diet: "VEG" },
];

const prisma = new PrismaClient();
const timings = { chapters: [], account: null };
try {
  const prev = JSON.parse(fs.readFileSync(TIMINGS_FILE, "utf8"));
  if (Array.isArray(prev.chapters)) timings.chapters = prev.chapters;
  if (prev.account) timings.account = prev.account;
} catch {}

function loadAccount() {
  try {
    return JSON.parse(fs.readFileSync(ACCOUNT_FILE, "utf8"));
  } catch {
    return null;
  }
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

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${BASE}/login`);
      if (res.ok) return;
    } catch {}
    await sleep(3000);
  }
  throw new Error(`Dev server not reachable at ${BASE}`);
}

function injectCursor() {
  const KEY = "__demo_cursor_pos";
  const draw = () => {
    if (document.getElementById("__demo_cursor")) return;
    let start = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    try {
      const s = sessionStorage.getItem(KEY);
      if (s) start = JSON.parse(s);
    } catch {}
    const el = document.createElement("div");
    el.id = "__demo_cursor";
    el.style.cssText = `position:fixed;left:${start.x}px;top:${start.y}px;width:26px;height:26px;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))`;
    el.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M5.3 2.6 19.2 12l-6.3 1.2 3.4 6.9-2.9 1.4-3.4-7L5.3 18.2z" fill="#ffffff" stroke="#111111" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(el);
    const ring = document.createElement("div");
    ring.id = "__demo_ripple";
    ring.style.cssText =
      "position:fixed;left:0;top:0;width:12px;height:12px;border-radius:9999px;border:3px solid rgba(225,90,43,.85);z-index:2147483646;pointer-events:none;opacity:0;transform:translate(-6px,-6px)";
    document.documentElement.appendChild(ring);
    window.addEventListener(
      "mousemove",
      (e) => {
        el.style.left = e.clientX + "px";
        el.style.top = e.clientY + "px";
        try {
          sessionStorage.setItem(KEY, JSON.stringify({ x: e.clientX, y: e.clientY }));
        } catch {}
      },
      true
    );
    window.addEventListener(
      "mousedown",
      (e) => {
        ring.style.transition = "none";
        ring.style.left = e.clientX + "px";
        ring.style.top = e.clientY + "px";
        ring.style.width = "12px";
        ring.style.height = "12px";
        ring.style.transform = "translate(-6px,-6px)";
        ring.style.opacity = "1";
        requestAnimationFrame(() => {
          ring.style.transition = "all .45s ease-out";
          ring.style.width = "46px";
          ring.style.height = "46px";
          ring.style.transform = "translate(-23px,-23px)";
          ring.style.opacity = "0";
        });
      },
      true
    );
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", draw, { once: true });
  } else {
    draw();
  }
}

async function clickEl(page, target, { pre = 260, post = 380 } = {}) {
  const loc =
    typeof target === "string" ? page.locator(target).first() : target.first ? target.first() : target;
  const box = await loc.boundingBox();
  if (!box) throw new Error(`No bounding box for ${target?.toString?.() || target}`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y, { steps: 18 });
  await sleep(pre);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
  await sleep(post);
}

async function moveTo(page, x, y) {
  await page.mouse.move(x, y, { steps: 22 });
  await sleep(320);
}

async function typeInto(page, locator, text, delay = 55) {
  await clickEl(page, locator, { post: 240 });
  await page.keyboard.press("Control+A").catch(() => {});
  await locator.pressSequentially(text, { delay });
  await sleep(220);
  const val = await locator.inputValue().catch(() => null);
  if (val !== text) await locator.fill(text);
}

async function scrollBy(page, dy, { steps = 18, delay = 45 } = {}) {
  const step = dy / steps;
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, step);
    await sleep(delay);
  }
}

async function wheelToTop(page) {
  await page.mouse.wheel(0, -20000);
  await sleep(500);
}

let browser;
const ctxQueue = [];

function recordStartFile(id) {
  return path.join(RAW, `${id}.webm`);
}

async function chapter(id, run, opts = {}) {
  const viewport = opts.mobile
    ? { width: 540, height: 1160 }
    : { width: 1920, height: 1080 };
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: Boolean(opts.mobile),
    hasTouch: Boolean(opts.mobile),
    storageState: opts.storageState,
    serviceWorkers: "block",
    recordVideo: { dir: RAW, size: viewport },
  });
  ctxQueue.push(context);
  context.addInitScript(injectCursor);
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  page.setDefaultNavigationTimeout(150000);
  page.on("pageerror", (e) => log("[pageerror]", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") log("[console]", m.text().slice(0, 200));
  });

  const entry = { id, video: null, marks: [], viewport };
  timings.chapters = timings.chapters.filter((c) => c.id !== id);
  timings.chapters.push(entry);
  const t0 = Date.now();
  const mark = (name) => {
    entry.marks.push({ name, t: Date.now() - t0 });
    log(`[${id}] mark ${name} @ ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  };
  log(`\n=== ${id} ===`);
  try {
    await run(page, context, mark, t0);
  } finally {
    const video = page.video();
    await context.close().catch(() => {});
    if (video) {
      const dest = recordStartFile(id);
      await video.saveAs(dest).catch(async () => {
        await sleep(1500);
        await video.saveAs(dest);
      });
      entry.video = dest;
      entry.durationMs = Date.now() - t0;
      log(`[${id}] saved ${path.basename(dest)} (${(entry.durationMs / 1000).toFixed(1)}s)`);
    }
    fs.writeFileSync(TIMINGS_FILE, JSON.stringify(timings, null, 2));
  }
}

async function ensureVerified(email) {
  const user = await withRetry(() => prisma.user.findUnique({ where: { email } }));
  if (!user) throw new Error(`User not found: ${email}`);
  const token = makeVerifyToken(user.id, user.email);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/api/auth/verify-email?token=${encodeURIComponent(token)}`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForURL(/\/login/, { timeout: 60000 }).catch(() => {});
  log("email verified ->", page.url());
  await ctx.close();
  return user;
}

async function warmEverything() {
  log("warming pages & API routes (not recorded)...");
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const existing = { email: "aarav.copperleaf.86998@gmail.com", password: PASSWORD };
  try {
    await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#email", { timeout: 60000 });
    await page.fill("#email", existing.email);
    await page.fill("#password", existing.password);
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await page.waitForURL(/\/dashboard/, { timeout: 120000 }).catch(async () => {
      log("warm login did not reach dashboard, continuing anonymous warm");
    });
  } catch (e) {
    log("warm login failed:", e.message);
  }
  const routes = [
    "/",
    "/register",
    "/login",
    "/dashboard",
    "/dashboard/orders",
    "/dashboard/menu",
    "/dashboard/categories",
    "/dashboard/tables",
    "/dashboard/appearance",
    "/dashboard/analytics",
    "/dashboard/profile",
    "/dashboard/settings",
  ];
  for (const route of routes) {
    const t = Date.now();
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" }).catch(() => {});
    await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
    log(`  warm ${route} ${Date.now() - t}ms`);
  }
  // Compile API routes with cheap requests (invalid bodies -> fast 4xx after compile)
  const apiWarm = [
    ["POST", "/api/auth/register", {}],
    ["POST", "/api/restaurants", {}],
    ["PATCH", "/api/menu-items/00000000-0000-0000-0000-000000000000", {}],
    ["POST", "/api/tables", {}],
    ["POST", "/api/public/orders", {}],
  ];
  for (const [method, url, body] of apiWarm) {
    const t = Date.now();
    await fetch(`${BASE}${url}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => {});
    log(`  warm api ${method} ${url} ${Date.now() - t}ms`);
  }
  await ctx.close();
}

async function loginExistingIfNeeded(account) {
  const statePath = path.join(STATE, "owner.json");
  if (fs.existsSync(statePath)) return statePath;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#email");
  await page.fill("#email", account.email);
  await page.fill("#password", PASSWORD);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 120000 });
  await ctx.storageState({ path: statePath });
  await ctx.close();
  return statePath;
}

async function main() {
  const only = process.argv.find((a) => a.startsWith("--only="));
  const onlySet = only ? new Set(only.slice("--only=".length).split(",")) : null;
  const want = (id) => !onlySet || onlySet.has(id);

  await waitForServer();
  const existingAccount = loadAccount();
  if (existingAccount) {
    log(`reusing account ${existingAccount.email}`);
  } else {
    log(`new account will be ${EMAIL}`);
  }

  browser = await chromium.launch({ headless: true });

  try {
    await warmEverything();

    // ch01 - homepage
    if (want("ch01")) {
      await chapter("ch01-home", async (page, _ctx, mark) => {
        await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
        await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
        await sleep(1200);
        await moveTo(page, 980, 420);
        await sleep(900);
        mark("scrollStart");
        await scrollBy(page, 530, { steps: 14 });
        await sleep(900);
        await moveTo(page, 1120, 620);
        await scrollBy(page, 640, { steps: 16 });
        await sleep(1400);
        await scrollBy(page, 700, { steps: 16 });
        await sleep(1400);
        await scrollBy(page, 700, { steps: 16 });
        await sleep(1600);
        await scrollBy(page, 700, { steps: 16 });
        await sleep(1500);
        await scrollBy(page, 700, { steps: 16 });
        await sleep(1600);
        await scrollBy(page, 600, { steps: 14 });
        await sleep(1800);
      });
    }

    // ch02 - signup
    if (want("ch02") && !existingAccount) {
      await chapter("ch02-signup", async (page, _ctx, mark) => {
        await page.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector("#name");
        await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
        await sleep(1000);
        await typeInto(page, page.locator("#name"), NAME);
        await typeInto(page, page.locator("#email"), EMAIL);
        await typeInto(page, page.locator("#password"), PASSWORD, 48);
        await sleep(400);
        await clickEl(page, page.getByRole("button", { name: /start 14-day free trial/i }), { post: 200 });
        await page.waitForURL(/\/verify-email/, { timeout: 120000 });
        await sleep(1600);
        mark("verificationSent");
        timings.account = { name: NAME, email: EMAIL, password: PASSWORD, restaurant: REST.name };
        fs.writeFileSync(ACCOUNT_FILE, JSON.stringify(timings.account, null, 2));
      });
      await ensureVerified(EMAIL);
    }

    const account = loadAccount();
    if (!account) throw new Error("No account available");

    // ch03 - login + onboarding (frsh account) or just onboarding
    if (want("ch03") && !fs.existsSync(path.join(STATE, "owner.json"))) {
      await chapter(
        "ch03-onboarding",
        async (page, context, mark, t0) => {
          await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("#email");
          await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
          await sleep(900);
          await typeInto(page, page.locator("#email"), account.email);
          await typeInto(page, page.locator("#password"), account.password, 48);
          await clickEl(page, page.getByRole("button", { name: /^sign in$/i }), { post: 400 });
          await page.waitForURL(/\/(dashboard|onboarding)/, { timeout: 150000 });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(800);
          mark("loggedIn");
          await page.goto(`${BASE}/onboarding`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("#ob-name", { timeout: 120000 });
          await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
          await sleep(1000);

          // Step 1
          await typeInto(page, page.locator("#ob-name"), REST.name);
          await typeInto(page, page.locator("#ob-city"), REST.city);
          await typeInto(page, page.locator("#ob-phone"), REST.phone);
          await typeInto(page, page.locator("#ob-desc"), REST.desc);
          await sleep(300);
          await clickEl(page, page.getByRole("button", { name: /save & build menu/i }), { post: 600 });
          await page.getByRole("button", { name: /continue to appearance/i }).waitFor({ timeout: 60000 });
          await sleep(600);
          mark("step1Done");

          // Step 2
          const suggestBtn = page.getByRole("button", { name: /add suggested categories/i });
          if (await suggestBtn.isVisible().catch(() => false)) {
            await clickEl(page, suggestBtn);
          }
          const dishForm = page.locator("form").filter({ has: page.getByRole("button", { name: "Add Dish" }) });
          await dishForm.locator('input[placeholder*="Dish name"]').waitFor({ timeout: 60000 });
          await sleep(500);
          for (const d of DISHES) {
            const nameInput = dishForm.locator('input[placeholder*="Dish name"]');
            const priceInput = dishForm.locator('input[type="number"]');
            await typeInto(page, nameInput, d.name, 42);
            await typeInto(page, priceInput, d.price, 70);
            const selects = dishForm.locator("select");
            await clickEl(page, selects.nth(0), { post: 200 });
            await selects.nth(0).selectOption({ label: d.category });
            await sleep(250);
            await clickEl(page, selects.nth(1), { post: 200 });
            await selects.nth(1).selectOption(d.diet);
            await sleep(250);
            await clickEl(page, dishForm.getByRole("button", { name: "Add Dish" }));
            const count = DISHES.indexOf(d) + 1;
            await page.getByText(`Added dishes (${count})`).first().waitFor({ timeout: 45000 });
            await sleep(350);
          }
          mark("dishesAdded");
          await clickEl(page, page.getByRole("button", { name: /continue to appearance/i }), { post: 500 });

          // Step 3
          await page.getByText(/step 3: customize appearance/i).waitFor({ timeout: 60000 });
          await sleep(1100);
          await clickEl(page, page.getByRole("button", { name: /save & continue/i }), { post: 400 });

          // Step 4
          const tableInput = page.getByPlaceholder(/table number/i);
          await tableInput.waitFor({ timeout: 60000 });
          await sleep(500);
          for (const n of [1, 2, 3]) {
            await typeInto(page, tableInput, String(n), 200);
            await clickEl(page, page.getByRole("button", { name: /add table qr/i }), { post: 200 });
            await page.locator(`img[alt="Table ${n} QR"]`).waitFor({ timeout: 45000 });
            await sleep(250);
          }
          await typeInto(page, page.locator("#ob-upi"), REST.upi, 40);
          await sleep(400);
          await clickEl(page, page.getByRole("button", { name: /review & publish/i }), { post: 400 });
          mark("tablesDone");

          // Step 5
          await page.getByText(/step 5: review & publish/i).waitFor({ timeout: 60000 });
          await sleep(1100);
          await clickEl(page, page.getByRole("button", { name: /publish digital menu/i }), { post: 300 });
          await page.waitForURL(/\/dashboard/, { timeout: 150000 });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1200);
          const skip = page.getByRole("button", { name: /^skip$/i });
          if (await skip.isVisible().catch(() => false)) {
            await clickEl(page, skip);
          }
          await sleep(1300);
          mark("published");
          await context.storageState({ path: path.join(STATE, "owner.json") });
        },
        {}
      );
    }

    const statePath = fs.existsSync(path.join(STATE, "owner.json"))
      ? path.join(STATE, "owner.json")
      : await loginExistingIfNeeded(account);

    const ownerRow = await withRetry(() =>
      prisma.user.findUnique({ where: { email: account.email }, include: { memberships: { include: { restaurant: true } } } })
    );
    if (!ownerRow) throw new Error("Owner user missing");
    const restaurant =
      ownerRow.memberships.find((m) => m.role === "OWNER")?.restaurant ||
      (await prisma.restaurant.findFirst({ where: { name: account.restaurant }, orderBy: { createdAt: "desc" } }));
    if (!restaurant) throw new Error("Restaurant missing");
    const table1 = await withRetry(() =>
      prisma.restaurantTable.findFirst({ where: { restaurantId: restaurant.id, tableNumber: "1" } })
    );
    const qr = table1 && (await prisma.qRCode.findFirst({ where: { tableId: table1.id } }));
    const menuItems = await prisma.menuItem.findMany({
      where: { restaurantId: restaurant.id },
      select: { id: true, name: true },
    });
    timings.account = { ...account, slug: restaurant.slug, restaurantId: restaurant.id, tableToken: qr?.token };
    fs.writeFileSync(ACCOUNT_FILE, JSON.stringify(timings.account, null, 2));

    // warm guest + API for the new restaurant before recorded chapters
    await fetch(`${BASE}/api/public/menu/${restaurant.slug}`).catch(() => {});
    if (qr) {
      const gctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
      const gp = await gctx.newPage();
      await gp.goto(`${BASE}/menu/${restaurant.slug}/t/${qr.token}`, { waitUntil: "domcontentloaded" }).catch(() => {});
      await gp.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
      await sleep(800);
      await gctx.close();
      await fetch(
        `${BASE}/api/public/table-session?slug=${encodeURIComponent(restaurant.slug)}&tableToken=${encodeURIComponent(qr.token)}`
      ).catch(() => {});
    }

    // ch04 - dashboard
    if (want("ch04")) {
      await chapter(
        "ch04-dashboard",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1600);
          const skip = page.getByRole("button", { name: /^skip$/i });
          if (await skip.isVisible().catch(() => false)) await clickEl(page, skip);
          await page.mouse.move(1300, 500, { steps: 20 });
          await sleep(900);
          mark("overview");
          await scrollBy(page, 620, { steps: 16 });
          await sleep(1300);
          await page.mouse.move(1450, 560, { steps: 14 });
          await sleep(700);
          await scrollBy(page, 520, { steps: 14 });
          await sleep(1300);
          await wheelToTop(page);
          await sleep(500);
          await clickEl(page, page.locator('a[href="/dashboard/menu"]').first(), { post: 300 });
          await page.waitForURL(/\/dashboard\/menu/, { timeout: 60000 });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1200);
          mark("menuOpened");
        },
        { storageState: statePath }
      );
    }

    // ch05 - menu editing
    if (want("ch05")) {
      await chapter(
        "ch05-menu",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/dashboard/menu`, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1400);
          mark("listReady");
          const butterRow = page.locator("tr").filter({ hasText: "Butter Chicken" }).first();
          const edit = butterRow.getByRole("button", { name: /edit dish/i }).first();
          await butterRow.scrollIntoViewIfNeeded();
          await sleep(600);
          await clickEl(page, edit);
          const dialog = page.getByRole("dialog");
          await dialog.waitFor({ timeout: 30000 });
          await sleep(900);
          const price = dialog.locator('input[placeholder="240"]');
          await typeInto(page, price, "499", 90);
          await sleep(500);
          mark("priceEdited");
          await clickEl(page, dialog.getByRole("button", { name: /save item/i }), { post: 400 });
          await page.getByText(/updated|saved|success/i).first().waitFor({ timeout: 20000 }).catch(() => {});
          await sleep(1200);
          await page.mouse.move(1500, 520, { steps: 16 });
          mark("saved");
        },
        { storageState: statePath }
      );
    }

    // ch06 - appearance
    if (want("ch06")) {
      await chapter(
        "ch06-appearance",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/dashboard/appearance`, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await page.getByRole("button", { name: /select color #15803d/i }).waitFor({ timeout: 120000 });
          await sleep(1500);
          mark("appearanceReady");
          await clickEl(page, page.getByRole("button", { name: /select color #e15a2b/i }), { post: 250 });
          await sleep(1200);
          await page.mouse.move(1300, 480, { steps: 16 });
          await sleep(700);
          mark("colorChanged");
          await clickEl(page, page.getByRole("button", { name: /select color #15803d/i }), { post: 250 });
          await sleep(900);
          await clickEl(page, page.getByRole("button", { name: /save theme/i }), { post: 500 });
          await sleep(1400);
          mark("saved");
        },
        { storageState: statePath }
      );
    }

    // ch07 - profile + tables
    if (want("ch07")) {
      await chapter(
        "ch07-profile-tables",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/dashboard/profile`, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1300);
          mark("profileReady");
          const desc = page.getByPlaceholder(/Tell diners about your cuisine/i);
          await desc.scrollIntoViewIfNeeded().catch(() => {});
          await sleep(400);
          await typeInto(page, desc, REST.tagline, 28);
          await sleep(400);
          await clickEl(page, page.getByRole("button", { name: /save changes/i }).first(), { post: 400 });
          await sleep(1300);
          mark("profileSaved");
          await clickEl(page, page.locator('a[href="/dashboard/tables"]').first(), { post: 300 });
          await page.waitForURL(/\/dashboard\/tables/, { timeout: 60000 });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1100);
          mark("tablesReady");
          await clickEl(page, page.getByRole("button", { name: /add table/i }).first());
          const dialog = page.getByRole("dialog");
          await dialog.waitFor({ timeout: 30000 });
          await sleep(700);
          const numInput = dialog.getByPlaceholder(/e\.g\. 1, 12, A1/i);
          await typeInto(page, numInput, "5", 200);
          await sleep(300);
          await clickEl(page, dialog.getByRole("button", { name: /create table/i }), { post: 500 });
          await sleep(1600);
          await scrollBy(page, 420, { steps: 12 });
          await sleep(1200);
          mark("tableAdded");
        },
        { storageState: statePath }
      );
    }

    // ch08 - logout + login
    if (want("ch08")) {
      await chapter(
        "ch08-logout-login",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1200);
          mark("dashboardReady");
          await clickEl(page, page.getByRole("button", { name: /^sign out$/i }).first(), { post: 600 });
          await page.waitForURL(/\/login/, { timeout: 60000 });
          await page.waitForSelector("#email");
          await sleep(900);
          mark("loggedOut");
          await typeInto(page, page.locator("#email"), account.email);
          await typeInto(page, page.locator("#password"), account.password, 44);
          await clickEl(page, page.getByRole("button", { name: /^sign in$/i }), { post: 400 });
          await page.waitForURL(/\/dashboard/, { timeout: 150000 });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await sleep(1400);
          mark("loggedIn");
        },
        { storageState: statePath }
      );
    }

    // ch09 - guest ordering
    if (want("ch09")) {
      if (!qr) throw new Error("QR token missing for guest chapter");
      await chapter(
        "ch09-guest",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/menu/${restaurant.slug}/t/${qr.token}`, { waitUntil: "domcontentloaded" });
          const add = page.getByRole("button", { name: /^ADD$/i }).first();
          await add.waitFor({ timeout: 90000 });
          await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
          await sleep(1400);
          mark("menuOpen");
          await scrollBy(page, 360, { steps: 12, delay: 55 });
          await sleep(1100);
          const addButtons = page.getByRole("button", { name: /^ADD$/i });
          await clickEl(page, addButtons.first(), { post: 500 });
          await sleep(500);
          await scrollBy(page, 260, { steps: 10, delay: 50 });
          await sleep(700);
          await clickEl(page, addButtons.first(), { post: 520 });
          await sleep(700);
          await clickEl(page, page.getByRole("button", { name: /view order/i }), { post: 700 });
          await sleep(600);
          await typeInto(page, page.getByPlaceholder("Guest name"), "Diya Sharma");
          await typeInto(page, page.getByPlaceholder("98765 43210"), "9829012345", 60);
          await sleep(400);
          await clickEl(page, page.getByRole("button", { name: /pay at counter/i }), { post: 500 });
          await sleep(500);
          mark("checkout");
          const [resp] = await Promise.all([
            page.waitForResponse(
              (r) => r.url().includes("/api/public/orders") && r.request().method() === "POST",
              { timeout: 90000 }
            ),
            clickEl(page, page.getByRole("button", { name: /place order/i }), { post: 300 }),
          ]);
          log("guest order status:", resp.status());
          if (!resp.ok()) {
            log("guest order failed, retrying once (visible in footage!)");
            await clickEl(page, page.getByRole("button", { name: /place order/i }), { post: 300 });
          }
          await page.getByText(/Order ORD-\d+/i).first().waitFor({ timeout: 60000 });
          await sleep(1800);
          mark("orderPlaced");
        },
        { mobile: true }
      );
    }

    // ch10 - live notifications
    if (want("ch10")) {
      await chapter(
        "ch10-live",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/dashboard/orders`, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
          await page
            .waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, { timeout: 60000 })
            .catch(() => {});
          await sleep(1500);
          const skip = page.getByRole("button", { name: /^skip$/i });
          if (await skip.isVisible().catch(() => false)) await clickEl(page, skip);
          await sleep(600);
          mark("ordersOpen");

          const menu = await prisma.menuItem.findMany({
            where: { restaurantId: restaurant.id, name: { in: ["Butter Chicken", "Garlic Naan"] } },
            select: { id: true },
          });
          const sres = await fetch(
            `${BASE}/api/public/table-session?slug=${encodeURIComponent(restaurant.slug)}&tableToken=${encodeURIComponent(qr.token)}`
          );
          const sjson = await sres.json().catch(() => ({}));
          const sessionToken = sjson?.sessionToken || sjson?.session?.sessionToken || null;
          const body = {
            restaurantSlug: restaurant.slug,
            tableToken: qr.token,
            sessionToken,
            idempotencyKey: `ord_${crypto.randomUUID()}`,
            orderType: "DINE_IN",
            paymentMethod: "CASH_AT_COUNTER",
            customerName: "Ananya Rao",
            customerPhone: "9829012345",
            items: menu.map((m) => ({ menuItemId: m.id, quantity: 1 })),
          };
          mark("placingApiOrder");
          const res = await fetch(`${BASE}/api/public/orders`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const data = await res.json().catch(() => ({}));
          log("api order:", res.status, data?.error || "");
          mark("apiOrderPlaced");
          await page.getByText(/New Order from Table 1/i).first().waitFor({ timeout: 45000 });
          mark("toast");
          await sleep(1300);
          const toastClose = page.locator("[data-sonner-toast] [data-close-button]").first();
          if (await toastClose.isVisible().catch(() => false)) {
            await clickEl(page, toastClose, { post: 450 });
          }
          await clickEl(page, page.getByRole("button", { name: /view notifications/i }), { post: 500 });
          const dialog = page.getByRole("dialog", { name: /live restaurant notifications/i });
          await dialog.waitFor({ timeout: 20000 });
          await sleep(1600);
          mark("panel");
          await clickEl(page, page.getByRole("button", { name: /close notifications/i }), { post: 400 });
          await sleep(300);
          await clickEl(page, page.getByRole("button", { name: /^Orders \(/i }).first(), { post: 500 });
          await page.mouse.move(1500, 560, { steps: 16 });
          await sleep(1600);
          mark("orderList");
        },
        { storageState: statePath }
      );
    }

    // ch11 - analytics
    if (want("ch11")) {
      await chapter(
        "ch11-analytics",
        async (page, _ctx, mark) => {
          await page.goto(`${BASE}/dashboard/analytics`, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
          await sleep(1600);
          const skip = page.getByRole("button", { name: /^skip$/i });
          if (await skip.isVisible().catch(() => false)) await clickEl(page, skip);
          await page.mouse.move(1250, 480, { steps: 18 });
          await sleep(1000);
          mark("charts");
          await scrollBy(page, 540, { steps: 14 });
          await sleep(1500);
          await scrollBy(page, 480, { steps: 12 });
          await sleep(1700);
        },
        { storageState: statePath }
      );
    }

    log("\nALL CHAPTERS DONE");
    fs.writeFileSync(TIMINGS_FILE, JSON.stringify(timings, null, 2));
  } finally {
    await browser?.close().catch(() => {});
    await prisma.$disconnect().catch(() => {});
  }
  process.exit(0);
}

main().catch((e) => {
  console.error("FAILED:", e);
  fs.writeFileSync(TIMINGS_FILE, JSON.stringify(timings, null, 2));
  process.exit(1);
});
