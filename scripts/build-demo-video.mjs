import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/Personal projects/project/qrcode_mvp";
const FFMPEG = "C:/Users/tanuj/AppData/Local/Temp/opencode/ffmpeg7/ffmpeg-7.1.1-essentials_build/bin/ffmpeg.exe";
const FFPROBE = "C:/Users/tanuj/AppData/Local/Temp/opencode/ffmpeg7/ffmpeg-7.1.1-essentials_build/bin/ffprobe.exe";
const SHOTS = path.join(ROOT, "out/real-demo/screenshots");
const CAPS = path.join(ROOT, "out/real-demo/video/captures");
const VIDEO_OUT = path.join(ROOT, "out/real-demo/video");
const BUILD = path.join(VIDEO_OUT, "build");
const AUDIO = path.join(BUILD, "audio");
const CLIPS = path.join(BUILD, "clips");
const CARDS = path.join(BUILD, "cards");
const CLEAN = path.join(BUILD, "clean");
const EDGE_AUD = path.join(BUILD, "audio-edge");
fs.mkdirSync(AUDIO, { recursive: true });
fs.mkdirSync(CLIPS, { recursive: true });

const scenes = [
  { id: "s01", image: path.join(CARDS, "title-card.png"), narration: "Tablory is a real-time QR ordering platform for restaurants. What you're about to see is not a mockup — it's a live restaurant, captured end to end." },
  { id: "s02", image: path.join(SHOTS, "01-register-filled.png"), narration: "It starts with a real sign-up. The form is filled, the account is created." },
  { id: "s03", image: path.join(SHOTS, "03-login-verified-banner.png"), narration: "Email verification is instant, and the owner is signed in, ready to set up the restaurant." },
  { id: "s04", image: path.join(SHOTS, "05-onboarding-step1-filled.png"), narration: "Onboarding captures the real restaurant: The Copper Leaf, in Jaipur." },
  { id: "s05", image: path.join(SHOTS, "07-onboarding-step2-dishes-added.png"), narration: "The actual menu goes in — six dishes across four categories, with prices." },
  { id: "s06", image: path.join(SHOTS, "09-onboarding-step4-tables-qr.png"), narration: "Every table gets its own QR code. Six tables, six codes, ready to print." },
  { id: "s07", image: path.join(SHOTS, "10-onboarding-step5-review.png"), narration: "One review step publishes the entire restaurant — live." },
  { id: "s08", image: path.join(SHOTS, "11-dashboard-overview.png"), narration: "The owner dashboard opens on live operations: tables, new orders, and payments due, in real time." },
  { id: "s09", image: path.join(SHOTS, "21-guest-menu-table1.png"), narration: "Now the guest side. A customer scans the Table 1 QR code, and the real menu opens in the browser. No app required." },
  { id: "s10", image: path.join(SHOTS, "22-guest-cart-one-item.png"), narration: "They add a dish to the order, and the cart and total update instantly." },
  { id: "s11", image: path.join(SHOTS, "23-guest-checkout.png"), narration: "Checkout confirms the table and their details, then places the order in one tap." },
  { id: "s12", image: path.join(SHOTS, "24-guest-order-placed.png"), narration: "Order placed. The kitchen sees it immediately." },
  { id: "s13", image: path.join(SHOTS, "25-live-orders-with-real-order.png"), render: path.join(CLEAN, "25.png"), narration: "Live orders update the floor: Table 1, a real order, and the amount due." },
  { id: "s14", image: path.join(CAPS, "29-owner-new-order-toast.png"), render: path.join(CLEAN, "29.png"), narration: "When another round arrives, the desk-bell alert fires: New Order from Table 1, with the dishes and the total." },
  { id: "s15", image: path.join(CAPS, "30-owner-notification-panel.png"), render: path.join(CLEAN, "30.png"), narration: "Every order lands in the live notification center: order number, table, items, and amount." },
  { id: "s16", image: path.join(SHOTS, "17-dashboard-analytics.png"), narration: "Analytics turns those real orders into insight — revenue, best sellers, and peak hours." },
  { id: "s17", image: path.join(CARDS, "end-card.png"), narration: "Tablory. Real menus, real orders, real-time service." },
];

for (const s of scenes) {
  if (!fs.existsSync(s.image)) {
    console.error("MISSING IMAGE:", s.image);
    process.exit(1);
  }
}

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...opts });
  if (r.status !== 0) {
    console.error("FAILED:", cmd, args.join(" "));
    console.error(r.stderr || r.stdout);
    process.exit(1);
  }
  return r.stdout;
};

const ffprobeDuration = (file) => {
  const out = run(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file]);
  return parseFloat(out.trim());
};

const audioFor = (s) => {
  const edgeWav = path.join(EDGE_AUD, `${s.id}.wav`);
  if (fs.existsSync(edgeWav)) return edgeWav;
  return path.join(AUDIO, `${s.id}.wav`);
};

console.log("1/4 synthesizing narration...");
const narrationFile = path.join(BUILD, "narration.json");
fs.writeFileSync(narrationFile, JSON.stringify(scenes.map(({ id, narration }) => ({ id, text: narration })), null, 2), "utf8");
const allAudio = scenes.every((s) => fs.existsSync(path.join(AUDIO, `${s.id}.wav`)));
if (allAudio && !process.argv.includes("--force-tts")) {
  console.log("   narration WAVs already present, skipping TTS");
} else {
  run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(ROOT, "scripts/tts-narration.ps1"), "-NarrationFile", narrationFile, "-AudioDir", AUDIO]);
}

console.log("2/4 timing scenes...");
for (const s of scenes) {
  const webm = path.join(EDGE_AUD, `${s.id}.webm`);
  const wav = path.join(EDGE_AUD, `${s.id}.wav`);
  if (fs.existsSync(webm) && !fs.existsSync(wav)) {
    run(FFMPEG, ["-y", "-hide_banner", "-loglevel", "error", "-i", webm, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", wav]);
  }
}
const LEAD = 0.35;
const TAIL = 0.95;
const plan = scenes.map((s, i) => {
  const nar = ffprobeDuration(audioFor(s));
  const dur = Math.round((nar + LEAD + TAIL) * 100) / 100;
  return { ...s, nar, dur, index: i };
});

console.log("3/4 rendering scene clips...");
for (const s of plan) {
  const isFirst = s.index === 0;
  const isLast = s.index === plan.length - 1;
  const fadeIn = isFirst ? ",fade=t=in:st=0:d=0.5" : "";
  const fadeOut = isLast ? `,fade=t=out:st=${(s.dur - 0.9).toFixed(2)}:d=0.9` : "";
  const audioFade = isLast ? ",afade=t=out:st=" + (s.dur - 0.9).toFixed(2) + ":d=0.9" : "";
  const img = path.join(CLEAN, `${s.id}.png`);
  const clip = path.join(CLIPS, `${s.id}.mp4`);
  run(FFMPEG, [
    "-y", "-hide_banner", "-loglevel", "error",
    "-loop", "1", "-framerate", "30", "-t", String(s.dur), "-i", img,
    "-i", audioFor(s),
    "-filter_complex",
    `[0:v]split=2[b][f];` +
      `[b]scale=480:270:force_original_aspect_ratio=increase,crop=480:270,gblur=sigma=12,scale=1920:1080,eq=brightness=-0.18:saturation=0.85[bg];` +
      `[f]scale=1920:1080:force_original_aspect_ratio=decrease[fg];` +
      `[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p${fadeIn}${fadeOut}[v];` +
      `[1:a]adelay=${Math.round(LEAD * 1000)}:all=1,apad=whole_dur=${s.dur},atrim=0:${s.dur},aresample=48000,asetpts=N/SR/TB${audioFade}[a]`,
    "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-r", "30",
    "-c:a", "aac", "-b:a", "192k",
    "-t", String(s.dur), "-movflags", "+faststart",
    clip,
  ]);
  console.log(`  ${s.id}.mp4 (${s.dur}s, narration ${s.nar.toFixed(2)}s)`);
}

console.log("4/4 assembling + captions...");
const listFile = path.join(BUILD, "list.txt");
fs.writeFileSync(listFile, plan.map((s) => `file 'clips/${s.id}.mp4'`).join("\n"), "utf8");
run(FFMPEG, ["-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "-movflags", "+faststart", "concat.mp4"], { cwd: BUILD });

const fmtAss = (t) => {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = Math.floor(t % 60);
  const cs = Math.round((t - Math.floor(t)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
};
const fmtSrt = (t) => {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = Math.floor(t % 60);
  const ms = Math.round((t - Math.floor(t)) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
};

const cues = [];
let clock = 0;
for (const s of plan) {
  const start = clock;
  clock += s.dur;
  const sentences = s.narration.match(/[^.!?]+[.!?]+["']?/g) || [s.narration];
  const trimmed = sentences.map((x) => x.trim()).filter(Boolean);
  const totalChars = trimmed.reduce((a, x) => a + x.length, 0);
  let t = start + LEAD;
  const speechEnd = start + LEAD + s.nar + 0.15;
  for (const sentence of trimmed) {
    const share = (sentence.length / totalChars) * (speechEnd - (start + LEAD));
    const cueStart = t;
    const cueEnd = t + share;
    cues.push({ start: cueStart, end: cueEnd, text: sentence });
    t = cueEnd;
  }
}

const wrap = (text, max) => {
  if (text.length <= max) return text;
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max && line) {
      lines.push(line.trim());
      line = w;
    } else {
      line = (line + " " + w).trim();
    }
  }
  if (line) lines.push(line.trim());
  if (lines.length <= 2) return lines.join("\\N");
  const mid = Math.ceil(lines.length / 2);
  return lines.slice(0, mid).join(" ") + "\\N" + lines.slice(mid).join(" ");
};

const assHeader = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Segoe UI,42,&H00FFFFFF,&H00FFFFFF,&H8C000000,&H8C000000,0,0,0,0,100,100,0.5,0,3,12,0,2,80,80,64,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
const assLines = cues.map(
  (c) => `Dialogue: 0,${fmtAss(c.start)},${fmtAss(c.end)},Default,,0,0,0,,${wrap(c.text, 62)}`
);
fs.writeFileSync(path.join(BUILD, "captions.ass"), assHeader + assLines.join("\n") + "\n", "utf8");

const srtLines = cues.map(
  (c, i) => `${i + 1}\n${fmtSrt(c.start)} --> ${fmtSrt(c.end)}\n${c.text}\n`
);
fs.writeFileSync(path.join(VIDEO_OUT, "captions.srt"), srtLines.join("\n"), "utf8");

const transcript = [
  "# Tablory — Real Demo Video Transcript",
  "",
  `Source: live capture of The Copper Leaf (Jaipur) on the local development stack. Screenshots: out/real-demo/screenshots + out/real-demo/video/captures.`,
  "",
];
let tStart = 0;
for (const s of plan) {
  transcript.push(`## ${s.id.toUpperCase()} — ${fmtSrt(tStart).replace(",", ".").slice(3, 11)}–${fmtSrt(tStart + s.dur).replace(",", ".").slice(3, 11)}`);
  transcript.push("");
  transcript.push(`![](${path.relative(VIDEO_OUT, s.evidence || s.image).replace(/\\/g, "/")})`);
  transcript.push("");
  transcript.push(`> ${s.narration}`);
  transcript.push("");
  tStart += s.dur;
}
fs.writeFileSync(path.join(VIDEO_OUT, "transcript.md"), transcript.join("\n"), "utf8");

const finalPath = path.join(VIDEO_OUT, "tablory-real-demo.mp4");
run(FFMPEG, [
  "-y", "-hide_banner", "-loglevel", "error",
  "-i", "concat.mp4",
  "-vf", "subtitles=captions.ass",
  "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
  "-c:a", "copy",
  "-movflags", "+faststart",
  finalPath,
], { cwd: BUILD });

const total = ffprobeDuration(finalPath);
console.log(`\nDONE: ${finalPath}`);
console.log(`duration: ${total.toFixed(2)}s (${Math.floor(total / 60)}m ${Math.round(total % 60)}s)`);
console.log(`scenes: ${plan.length}, captions: ${cues.length}`);
process.exit(0);
