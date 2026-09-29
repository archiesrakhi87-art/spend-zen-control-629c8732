// Renders the invitation.
//   node render.mjs --preview 2,8,14      → PNG stills in ./preview/
//   node render.mjs                        → full MP4 in ./out/  (needs ffmpeg + music)
import { createRequire } from "module";
import { spawn, execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const args = process.argv.slice(2);
const previewIdx = args.indexOf("--preview");
const FPS = 30, DURATION = 35;

const browser = await chromium.launch({ args: ["--force-device-scale-factor=1", "--font-render-hinting=none"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error("PAGE ERROR:", e.message));
page.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text()); });
const STILL = args.includes("--still");
await page.goto(pathToFileURL(path.join(here, "index.html")).href + (STILL ? "?still" : ""));
await page.evaluate(() => window.ready);
await page.waitForTimeout(300);

const stage = page.locator("#stage");

if (STILL) {
  fs.mkdirSync(path.join(here, "out"), { recursive: true });
  await page.evaluate(() => window.renderAt(6));
  await stage.screenshot({ path: path.join(here, "out", "Praneel-Prisha-Invitation-Card.png") });
  await stage.screenshot({ path: path.join(here, "out", "Praneel-Prisha-Invitation-Card.jpg"), type: "jpeg", quality: 95 });
  await browser.close();
  console.log("wrote still card");
  process.exit(0);
}

if (previewIdx >= 0) {
  fs.mkdirSync(path.join(here, "preview"), { recursive: true });
  for (const t of args[previewIdx + 1].split(",").map(Number)) {
    await page.evaluate((t) => window.renderAt(t), t);
    await stage.screenshot({ path: path.join(here, "preview", `t${t.toFixed(2)}.png`) });
    console.log("preview", t);
  }
  await browser.close();
  process.exit(0);
}

// ── full render ──
fs.mkdirSync(path.join(here, "out"), { recursive: true });
const audio = path.join(here, "out", "audio.m4a");
if (!fs.existsSync(audio)) execSync(`bash "${path.join(here, "make-audio.sh")}"`, { stdio: "inherit", env: { ...process.env, FFMPEG } });
const outFile = path.join(here, "out", "Praneel-Prisha-6th-Birthday-Invitation.mp4");
const ff = spawn(FFMPEG, [
  "-y", "-hide_banner", "-loglevel", "error",
  "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
  "-i", audio,
  "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-maxrate", "5M", "-bufsize", "10M",
  "-profile:v", "high", "-level", "4.1", "-pix_fmt", "yuv420p", "-r", String(FPS),
  "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", outFile,
], { stdio: ["pipe", "inherit", "inherit"] });

const N = FPS * DURATION;
for (let i = 0; i < N; i++) {
  await page.evaluate((t) => window.renderAt(t), i / FPS);
  const buf = await stage.screenshot({ type: "jpeg", quality: 96 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % 60 === 0) console.log(`frame ${i}/${N}`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await browser.close();
console.log("wrote", outFile);
