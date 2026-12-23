import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/Personal projects/project/qrcode_mvp";
const FFMPEG = "C:/Users/tanuj/AppData/Local/Temp/opencode/ffmpeg7/ffmpeg-7.1.1-essentials_build/bin/ffmpeg.exe";
const SHOTS = path.join(ROOT, "out/real-demo/screenshots");
const CAPS = path.join(ROOT, "out/real-demo/video/captures");
const CARDS = path.join(ROOT, "out/real-demo/video/build/cards");
const CLEAN = path.join(ROOT, "out/real-demo/video/build/clean");
fs.mkdirSync(CLEAN, { recursive: true });

const jobs = [
  { id: "s01", src: path.join(CARDS, "title-card.png") },
  { id: "s02", src: path.join(SHOTS, "01-register-filled.png"), crop: "1440:880:0:0" },
  { id: "s03", src: path.join(SHOTS, "03-login-verified-banner.png"), crop: "1440:880:0:0" },
  { id: "s04", src: path.join(SHOTS, "05-onboarding-step1-filled.png"), crop: "1440:880:0:0" },
  { id: "s05", src: path.join(SHOTS, "07-onboarding-step2-dishes-added.png"), crop: "1440:880:0:0" },
  { id: "s06", src: path.join(SHOTS, "09-onboarding-step4-tables-qr.png"), crop: "1440:880:0:0" },
  { id: "s07", src: path.join(SHOTS, "10-onboarding-step5-review.png"), crop: "1440:880:0:0" },
  { id: "s08", src: path.join(SHOTS, "11-dashboard-overview.png"), crop: "1440:880:0:0" },
  { id: "s09", src: path.join(SHOTS, "21-guest-menu-table1.png"), crop: "780:1500:0:0" },
  { id: "s10", src: path.join(SHOTS, "22-guest-cart-one-item.png"), crop: "780:1460:0:0" },
  { id: "s11", src: path.join(SHOTS, "23-guest-checkout.png"), crop: "780:1460:0:0" },
  { id: "s12", src: path.join(SHOTS, "24-guest-order-placed.png"), crop: "780:1460:0:0" },
  { id: "s13", src: path.join(SHOTS, "25-live-orders-with-real-order.png"), crop: "1440:880:0:0" },
  { id: "s14", src: path.join(CAPS, "29-owner-new-order-toast.png"), crop: "1440:880:0:0" },
  { id: "s15", src: path.join(CAPS, "30-owner-notification-panel.png"), crop: "1440:880:0:0" },
  { id: "s16", src: path.join(SHOTS, "17-dashboard-analytics.png"), crop: "1440:880:0:0" },
  { id: "s17", src: path.join(CARDS, "end-card.png") },
];

for (const j of jobs) {
  const out = path.join(CLEAN, `${j.id}.png`);
  const args = ["-y", "-hide_banner", "-loglevel", "error", "-i", j.src];
  if (j.crop) args.push("-vf", `crop=${j.crop}`);
  args.push(out);
  const r = spawnSync(FFMPEG, args, { encoding: "utf8" });
  if (r.status !== 0) {
    console.error(j.id, r.stderr);
    process.exit(1);
  }
  console.log(`${j.id} ok ${j.crop || "full"}`);
}
process.exit(0);
