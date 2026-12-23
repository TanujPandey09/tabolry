import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LIVE = path.resolve("out/real-demo/video/live");
const RAW = path.join(LIVE, "raw");
const BUILD = path.join(LIVE, "build");
const AUDIO = path.join(BUILD, "audio");
const SEGS = path.join(BUILD, "segs");
const ASSETS = path.resolve("out/real-demo/video/build/cards");
const FF =
  "C:/Users/tanuj/AppData/Local/Temp/opencode/ffmpeg7/ffmpeg-7.1.1-essentials_build/bin/ffmpeg.exe";
const FP =
  "C:/Users/tanuj/AppData/Local/Temp/opencode/ffmpeg7/ffmpeg-7.1.1-essentials_build/bin/ffprobe.exe";
const TTS_DIR = path.join(process.env.TEMP, "opencode", "edge-tts");
const OUT = path.resolve("out/real-demo/video");

fs.mkdirSync(BUILD, { recursive: true });
fs.mkdirSync(AUDIO, { recursive: true });
fs.mkdirSync(SEGS, { recursive: true });

const log = (...a) => console.log(" ", ...a);

function dur(file) {
  const out = execFileSync(FP, [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    file,
  ]).toString().trim();
  const d = parseFloat(out);
  if (!Number.isFinite(d)) throw new Error("no duration for " + file);
  return d;
}

function ff(args, opts = {}) {
  return execFileSync(FF, ["-y", "-hide_banner", "-loglevel", "error", ...args], {
    cwd: opts.cwd || BUILD,
    maxBuffer: 1024 * 1024 * 64,
  });
}

const chapters = [
  {
    id: "intro",
    label: null,
    card: path.join(ASSETS, "title-card.png"),
    sentences: [
      "Meet Tablory, the live operating system for your restaurant.",
      "Here is the entire journey, recorded live, start to finish.",
    ],
    fadeIn: true,
  },
  {
    id: "ch01",
    label: "01  Homepage",
    file: path.join(RAW, "ch01-home.webm"),
    segments: [[7.0, 33.0]],
    sentences: [
      "This is the homepage.",
      "Diners scan one QR code and your menu opens instantly. No app, no sign-up.",
      "Let us create an account and set everything up, live.",
    ],
  },
  {
    id: "ch02",
    label: "02  Create your account",
    file: path.join(RAW, "ch02-signup.webm"),
    segments: [[0.8, 16.0], [70.6, 76.2]],
    sentences: [
      "It starts with a quick sign-up: name, email, password.",
      "Fourteen days free. Verify your email, and you are in.",
    ],
  },
  {
    id: "ch03",
    label: "03  Set up your restaurant",
    file: path.join(RAW, "ch03-onboarding.webm"),
    segments: [[38.0, 273.0]],
    speed: 2.0,
    sentences: [
      "Setup starts with the essentials, then your menu.",
      "Suggested categories, real dishes and prices, added in seconds.",
      "Pick your brand accent, add tables, and every table gets its own QR code.",
      "Attach UPI, review, and publish. Your digital menu is live.",
    ],
  },
  {
    id: "ch04",
    label: "04  Dashboard",
    file: path.join(RAW, "ch04-dashboard.webm"),
    segments: [[32.0, 39.8]],
    sentences: [
      "This is your dashboard.",
      "Sales, live orders, occupied tables and payment due, updating in real time.",
    ],
  },
  {
    id: "ch05",
    label: "05  Menu management",
    file: path.join(RAW, "ch05-menu.webm"),
    segments: [[11.5, 24.9]],
    sentences: [
      "Menu management is instant.",
      "Edit a price, save, and it is live for guests immediately.",
    ],
  },
  {
    id: "ch06",
    label: "06  Brand appearance",
    file: path.join(RAW, "ch06-appearance.webm"),
    segments: [[18.6, 29.5]],
    sentences: [
      "Make it yours.",
      "Pick a brand accent and watch the live preview update instantly.",
    ],
  },
  {
    id: "ch07",
    label: "07  Profile and tables",
    file: path.join(RAW, "ch07-profile-tables.webm"),
    segments: [[17.5, 49.6]],
    sentences: [
      "Your restaurant profile, description and tables all live here.",
      "Add a table, get its QR code, ready to print.",
    ],
  },
  {
    id: "ch08",
    label: "08  Sign in",
    file: path.join(RAW, "ch08-logout-login.webm"),
    segments: [[8.6, 30.5]],
    sentences: [
      "Sign out, and sign back in.",
      "Your workspace is exactly where you left it.",
    ],
  },
  {
    id: "ch09",
    label: "09  Guest ordering",
    file: path.join(RAW, "ch09-guest.webm"),
    segments: [[3.6, 26.6]],
    sentences: [
      "Now the guest side.",
      "Scan the QR at Table 1. The menu opens instantly, in your brand color.",
      "Add dishes, review the cart, enter a name and phone, and place the order.",
    ],
  },
  {
    id: "ch10",
    label: "10  Live notifications",
    file: path.join(RAW, "ch10-live.webm"),
    segments: [[44.6, 51.4]],
    sentences: [
      "And the best part for the restaurant: the order arrives live.",
      "The chime rings, and the toast shows the table, the round and the total.",
      "No refresh. No phone call.",
    ],
  },
  {
    id: "outro",
    label: null,
    card: path.join(ASSETS, "end-card.png"),
    sentences: ["Tablory. Scan, order, serve.", "Start your free trial today."],
    fadeOut: true,
  },
];

// 1. TTS jobs
const jobs = [];
for (const ch of chapters) {
  ch.sentences.forEach((text, i) => jobs.push({ id: `${ch.id}_s${i}`, text }));
}
const jobsFile = path.join(BUILD, "tts-jobs.json");
fs.writeFileSync(jobsFile, JSON.stringify(jobs, null, 2));
log("generating voiceover:", jobs.length, "sentences");
execFileSync("node", [path.join(TTS_DIR, "tts-live.mjs"), jobsFile, AUDIO], {
  cwd: TTS_DIR,
  stdio: "inherit",
});

// 2. Sentence wavs + durations
const GAP = 0.45;
const HEAD = 0.55;
ff([
  "-f", "lavfi",
  "-i", "anullsrc=r=48000:cl=mono",
  "-t", String(GAP),
  "-c:a", "pcm_s16le",
  path.join(AUDIO, "_gap.wav"),
]);
ff([
  "-f", "lavfi",
  "-i", "anullsrc=r=48000:cl=mono",
  "-t", String(HEAD),
  "-c:a", "pcm_s16le",
  path.join(AUDIO, "_head.wav"),
]);

for (const ch of chapters) {
  ch.sentenceData = ch.sentences.map((text, i) => {
    const id = `${ch.id}_s${i}`;
    const mp3 = path.join(AUDIO, id + ".mp3");
    const wav = path.join(AUDIO, id + ".wav");
    ff(["-i", mp3, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", wav]);
    return { id, text, wav, dur: dur(wav) };
  });
}

// 3. Per-chapter audio + captions
const assCaps = [];
const srtCaps = [];
function assTime(t) {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const cs = Math.round((t - Math.floor(t)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(Math.min(cs, 99)).padStart(2, "0")}`;
}
function srtTime(t) {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const ms = Math.round((t - Math.floor(t)) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(Math.min(ms, 999)).padStart(3, "0")}`;
}

for (const ch of chapters) {
  const inputs = [path.join(AUDIO, "_head.wav")];
  for (let i = 0; i < ch.sentenceData.length; i++) {
    inputs.push(ch.sentenceData[i].wav);
    if (i < ch.sentenceData.length - 1) inputs.push(path.join(AUDIO, "_gap.wav"));
  }
  const args = [];
  inputs.forEach((f) => args.push("-i", f));
  const filter = inputs.map((_, i) => `[${i}:a]`).join("") + `concat=n=${inputs.length}:v=0:a=1[a]`;
  args.push("-filter_complex", filter, "-map", "[a]", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", path.join(AUDIO, ch.id + ".wav"));
  ff(args);

  ch.audioDur = dur(path.join(AUDIO, ch.id + ".wav"));
  let cursor = HEAD;
  for (const sd of ch.sentenceData) {
    ch.captions = ch.captions || [];
    ch.captions.push({ start: cursor, end: cursor + sd.dur, text: sd.text });
    cursor += sd.dur + GAP;
  }
}

// 4. Chapter videos
let offset = 0;
const timeline = [];
for (const ch of chapters) {
  log("rendering", ch.id);
  const audioWav = path.join(AUDIO, ch.id + ".wav");

  if (ch.card) {
    const visDur = 3.4;
    const FINAL = Math.max(visDur, ch.audioDur + 1.2);
    let vf = "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p";
    if (ch.fadeIn) vf += ",fade=t=in:st=0:d=0.6";
    if (ch.fadeOut) vf += ",fade=t=in:st=0:d=0.5,fade=t=out:st=" + (FINAL - 0.7).toFixed(2) + ":d=0.7";
    const segPath = path.join(SEGS, ch.id + ".mp4");
    if (fs.existsSync(segPath) && fs.statSync(segPath).size > 10000) {
      log("reusing", ch.id);
    } else {
      ff([
        "-loop", "1", "-t", String(FINAL), "-i", ch.card,
        "-i", audioWav,
        "-vf", vf,
        "-map", "0:v", "-map", "1:a",
        "-t", String(FINAL),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30",
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "1",
        "-movflags", "+faststart",
        segPath,
      ]);
    }
    ch.visDur = visDur;
    ch.finalDur = FINAL;
  } else {
    const segArgs = [];
    let visDur = 0;
    for (const [s, e] of ch.segments) {
      segArgs.push("-ss", String(s), "-to", String(e), "-i", ch.file);
      visDur += e - s;
    }
    const speed = ch.speed || 1;
    visDur = visDur / speed;
    const finalDur = Math.max(visDur, ch.audioDur + 0.9);
    const pad = Math.max(0, finalDur - visDur);

    const parts = [];
    ch.segments.forEach((_, i) => {
      const sp = speed !== 1 ? `setpts=PTS/${speed},` : "";
      parts.push(`[${i}:v]${sp}fps=30[v${i}]`);
    });
    let chain;
    if (ch.segments.length > 1) {
      const cat = ch.segments.map((_, i) => `[v${i}]`).join("");
      parts.push(`${cat}concat=n=${ch.segments.length}:v=1:a=0[vc]`);
      chain = "[vc]";
    } else {
      chain = "[v0]";
    }
    const hold = (pad + 4).toFixed(2);
    parts.push(
      `${chain}split=2[b][f];` +
        `[b]scale=480:270:force_original_aspect_ratio=increase,crop=480:270,gblur=sigma=12,scale=1920:1080,eq=brightness=-0.18:saturation=0.85[bg];` +
        `[f]scale=1920:1080:force_original_aspect_ratio=decrease[fg];` +
        `[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,tpad=stop_mode=clone:stop_duration=${hold},trim=duration=${finalDur.toFixed(3)},format=yuv420p[vout]`
    );
    const aIdx = ch.segments.length;
    parts.push(`[${aIdx}:a]apad=whole_dur=${finalDur.toFixed(2)}[aout]`);

    const segPath = path.join(SEGS, ch.id + ".mp4");
    if (fs.existsSync(segPath) && fs.statSync(segPath).size > 10000) {
      log("reusing", ch.id);
    } else {
      ff([
        ...segArgs,
        "-i", audioWav,
        "-filter_complex", parts.join(";"),
        "-map", "[vout]", "-map", "[aout]",
        "-t", String(finalDur.toFixed(2)),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30",
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "1",
        "-movflags", "+faststart",
        segPath,
      ]);
    }
    ch.visDur = visDur;
    ch.finalDur = finalDur;
  }

  // captions shifted to global timeline
  for (const c of ch.captions) {
    assCaps.push({
      start: offset + c.start,
      end: offset + Math.min(c.end, ch.finalDur - 0.05),
      text: c.text,
      style: "Default",
    });
    srtCaps.push({
      start: offset + c.start,
      end: offset + Math.min(c.end, ch.finalDur - 0.05),
      text: c.text,
    });
  }
  if (ch.label) {
    assCaps.push({
      start: offset + 0.15,
      end: offset + 3.2,
      text: ch.label,
      style: "Chapter",
    });
  }
  timeline.push({ id: ch.id, start: offset, end: offset + ch.finalDur, label: ch.label, sentences: ch.sentences });
  offset += ch.finalDur;
  fs.writeFileSync(
    path.join(BUILD, "timeline.json"),
    JSON.stringify({ total: offset, chapters: timeline }, null, 2)
  );
}

// 5. ASS + SRT
const assHead = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Segoe UI,40,&H00FFFFFF,&H00FFFFFF,&H8C000000,&H8C000000,0,0,0,0,100,100,0.5,0,3,12,0,2,80,80,60,1
Style: Chapter,Segoe UI,30,&H00FFFFFF,&H00FFFFFF,&H8C1B1A18,&H8C1B1A18,1,0,0,0,100,100,0.3,0,3,10,0,7,56,56,42,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
const assBody = assCaps
  .sort((a, b) => a.start - b.start)
  .map((c) => {
    const effect = c.style === "Chapter" ? "{\\fad(250,350)}" : "";
    return `Dialogue: 0,${assTime(c.start)},${assTime(c.end)},${c.style},,0,0,0,,${effect}${c.text}`;
  })
  .join("\n");
fs.writeFileSync(path.join(BUILD, "captions.ass"), assHead + assBody + "\n", "utf8");

const srtBody = srtCaps
  .sort((a, b) => a.start - b.start)
  .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`)
  .join("\n");
fs.writeFileSync(path.join(OUT, "captions-live.srt"), srtBody, "utf8");

// 6. One-pass final render (concat filter + burned captions)
log("final render:", timeline.length, "chapters,", offset.toFixed(1) + "s");
const finalPath = path.join(OUT, "tablory-live-demo.mp4");
const segPaths = chapters.map((c) => path.join(SEGS, c.id + ".mp4"));
const wavPaths = chapters.map((c) => path.join(AUDIO, c.id + ".wav"));
const inArgs = [...segPaths, ...wavPaths].flatMap((f) => ["-i", f]);
const n = chapters.length;
const vcat = chapters.map((_, i) => `[${i}:v]`).join("") + `concat=n=${n}:v=1:a=0[vc]`;
const apads = chapters.map(
  (c, i) => `[${n + i}:a]apad=whole_dur=${c.finalDur.toFixed(3)}[aw${i}]`
);
const acat =
  apads.join(";") +
  ";" +
  chapters.map((_, i) => `[aw${i}]`).join("") +
  `concat=n=${n}:v=0:a=1[ac]`;
const fc = `${vcat};[vc]setsar=1,ass=captions.ass,format=yuv420p[v];${acat};[ac]aresample=48000[a]`;
ff(
  [
    ...inArgs,
    "-filter_complex", fc,
    "-map", "[v]", "-map", "[a]",
    "-t", offset.toFixed(2),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", "30",
    "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "1",
    "-movflags", "+faststart",
    finalPath,
  ],
  { cwd: BUILD }
);

// 7. Transcript
const lines = [
  "# Tablory live walkthrough - narration transcript",
  "",
  `- Rendered: ${new Date().toISOString()}`,
  `- Length: ${(offset / 60).toFixed(1)} min (${offset.toFixed(1)}s)`,
  "- Source: Playwright live captures of the real app, real account, real orders",
  "",
];
for (const t of timeline) {
  lines.push(`## ${t.label || t.id}  (${t.start.toFixed(1)}s - ${t.end.toFixed(1)}s)`);
  t.sentences.forEach((s) => lines.push(`- ${s}`));
  lines.push("");
}
fs.writeFileSync(path.join(OUT, "transcript-live.md"), lines.join("\n"), "utf8");

// 9. Verify output
const finalDur = dur(finalPath);
log("FINAL:", finalPath, finalDur.toFixed(1) + "s", (fs.statSync(finalPath).size / 1048576).toFixed(1) + " MB");
const frames = [0.04, 0.18, 0.42, 0.6, 0.78, 0.94];
frames.forEach((p, i) => {
  const t = (finalDur * p).toFixed(2);
  ff(["-ss", t, "-i", finalPath, "-frames:v", "1", path.join(LIVE, `check-final-${i}.png`)]);
});
log("done");
