// Record the homepage first-run walkthrough video and matching WebP poster.
//
// Usage:
//   bun scripts/record-onboarding.ts --cashpilot-dir ../CashPilot
//   bun scripts/record-onboarding.ts --url http://127.0.0.1:8101/onboarding --token <setup-token>
//
// Starts a throwaway demo instance when --cashpilot-dir is given, runs a paced
// Playwright walkthrough at 2x device scale (2560x1600) with a smooth cursor
// and click highlights, masks the setup token, and downscales to a crisp
// 1280x800 silent H.264 MP4 (+faststart) and matching WebP poster.

import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Locator, type Page } from "playwright";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const OUT_MP4 = join(ROOT, "public/media/onboarding.mp4");
const OUT_POSTER = join(ROOT, "public/media/onboarding-poster.webp");

const VIEWPORT = { width: 1280, height: 800 };
const SCALE = 2;
const DEMO_USER = "demo";
const DEMO_PASSWORD = "demo-password-1";

function parseArgs() {
  const args = process.argv.slice(2);
  let url = "";
  let token = process.env.CASHPILOT_SETUP_TOKEN ?? "";
  let cashpilotDir = "";
  let port = 8100;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--url" && args[i + 1]) url = args[++i];
    else if (arg === "--token" && args[i + 1]) token = args[++i];
    else if (arg === "--cashpilot-dir" && args[i + 1]) cashpilotDir = resolve(args[++i]);
    else if (arg === "--port" && args[i + 1]) port = Number(args[++i]);
  }
  return { url, token, cashpilotDir, port };
}

async function waitForHttp(url: string, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const remaining = Math.max(1, deadline - Date.now());
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(Math.min(remaining, 5_000)) });
      if (res.ok) return;
    } catch {
      // server still booting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function startDemoServer(cashpilotDir: string, port: number) {
  const seedDir = mkdtempSync(join(tmpdir(), "cashpilot-tour-seed-"));
  const proc = spawn(
    "uv",
    ["run", "python", "scripts/ui_demo_seed.py", seedDir, "--serve", String(port)],
    { cwd: cashpilotDir, stdio: ["ignore", "pipe", "pipe"], detached: true },
  );

  let token = "";
  let logs = "";
  const tokenRe = /create the owner account:\s+([A-Za-z0-9_-]+)/;

  const onChunk = (chunk: Buffer) => {
    const text = chunk.toString("utf8");
    logs += text;
    const m = text.match(tokenRe);
    if (m) token = m[1];
  };
  proc.stdout.on("data", onChunk);
  proc.stderr.on("data", onChunk);

  const killGroup = (signal: NodeJS.Signals) => {
    if (!proc.pid) return;
    try {
      process.kill(-proc.pid, signal);
    } catch {
      try {
        proc.kill(signal);
      } catch {
        // already exited
      }
    }
  };

  const stop = async () => {
    proc.stdout.destroy();
    proc.stderr.destroy();
    killGroup("SIGTERM");
    await new Promise<void>((r) => {
      const timer = setTimeout(() => {
        killGroup("SIGKILL");
        r();
      }, 3_000);
      proc.once("exit", () => {
        clearTimeout(timer);
        r();
      });
    });
    for (const suffix of ["", "-fresh", "-empty"]) {
      rmSync(seedDir + suffix, { recursive: true, force: true });
    }
  };

  const onboardingUrl = `http://127.0.0.1:${port + 1}/onboarding`;
  try {
    const deadline = Date.now() + 30_000;
    while (!token && Date.now() < deadline) {
      if (proc.exitCode !== null) {
        throw new Error(`ui_demo_seed.py exited early (${proc.exitCode}):\n${logs}`);
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!token) {
      throw new Error(`Could not find setup token in ui_demo_seed.py output:\n${logs}`);
    }

    await waitForHttp(onboardingUrl);
  } catch (err) {
    await stop();
    throw err;
  }

  return { onboardingUrl, token, stop };
}

// Injected into every page so the pointer and click ripple survive navigations
// and #setup_token is masked before any keystroke lands in it.
const OVERLAY_SCRIPT = `
(() => {
  const maskToken = () => {
    const el = document.getElementById('setup_token');
    if (el && el.type !== 'password') el.type = 'password';
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', maskToken, { once: true });
  } else {
    maskToken();
  }

  const ensureOverlay = () => {
    if (document.getElementById('__demo-cursor')) return;
    const style = document.createElement('style');
    style.id = '__demo-cursor-style';
    style.textContent = \`
      #__demo-cursor {
        position: fixed;
        top: 0;
        left: 0;
        width: 24px;
        height: 24px;
        pointer-events: none;
        z-index: 2147483647;
        transform: translate3d(-100px, -100px, 0);
        opacity: 0;
        transition: opacity 180ms ease;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.48));
      }
      #__demo-cursor.visible { opacity: 1; }
      .__demo-ripple {
        position: fixed;
        width: 34px;
        height: 34px;
        margin-left: -17px;
        margin-top: -17px;
        border-radius: 999px;
        border: 2px solid rgba(251, 113, 133, 0.95);
        background: rgba(251, 113, 133, 0.22);
        pointer-events: none;
        z-index: 2147483646;
        transform: scale(0.35);
        opacity: 0.95;
        animation: __demo-ripple-anim 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes __demo-ripple-anim {
        to {
          transform: scale(1.45);
          opacity: 0;
        }
      }
    \`;
    document.head.appendChild(style);

    const cursor = document.createElement('div');
    cursor.id = '__demo-cursor';
    cursor.innerHTML = \`
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4.5 2.5L4.5 19.2L8.9 15.1L12.1 21.4L14.8 20.1L11.6 13.8L17.4 13.8L4.5 2.5Z"
              fill="#ffffff" stroke="#0f1117" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>
    \`;
    document.body.appendChild(cursor);

    const saved = sessionStorage.getItem('__demo_cursor_pos');
    if (saved) {
      try {
        const { x, y, visible } = JSON.parse(saved);
        cursor.style.transform = \`translate3d(\${x}px, \${y}px, 0)\`;
        if (visible) cursor.classList.add('visible');
      } catch {}
    }
  };

  if (document.body) ensureOverlay();
  else document.addEventListener('DOMContentLoaded', ensureOverlay, { once: true });

  window.__demoSetCursor = (x, y, visible = true) => {
    ensureOverlay();
    const cursor = document.getElementById('__demo-cursor');
    cursor.style.transform = \`translate3d(\${x}px, \${y}px, 0)\`;
    cursor.classList.toggle('visible', visible);
    sessionStorage.setItem('__demo_cursor_pos', JSON.stringify({ x, y, visible }));
  };

  window.__demoPulse = (x, y) => {
    ensureOverlay();
    const el = document.createElement('div');
    el.className = '__demo-ripple';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 460);
  };
})();
`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class SmoothCursor {
  x = 860;
  y = 620;

  async show(page: Page, x = this.x, y = this.y) {
    this.x = x;
    this.y = y;
    await page.mouse.move(x, y);
    await page.evaluate(([px, py]) => (window as any).__demoSetCursor(px, py, true), [x, y]);
  }

  async hide(page: Page) {
    await page.evaluate(([px, py]) => (window as any).__demoSetCursor(px, py, false), [this.x, this.y]);
  }

  async moveTo(page: Page, targetX: number, targetY: number, durationMs = 520) {
    const startX = this.x;
    const startY = this.y;
    const dx = targetX - startX;
    const dy = targetY - startY;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(14, Math.round(durationMs / 16));
    // Gentle arc perpendicular to travel direction for a natural hand motion.
    const arc = Math.min(28, dist * 0.08) * (dy >= 0 ? 1 : -1);
    const ctrlX = (startX + targetX) / 2 - (dy / (dist || 1)) * arc;
    const ctrlY = (startY + targetY) / 2 + (dx / (dist || 1)) * arc;

    const started = performance.now();
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const inv = 1 - ease;
      const x = inv * inv * startX + 2 * inv * ease * ctrlX + ease * ease * targetX;
      const y = inv * inv * startY + 2 * inv * ease * ctrlY + ease * ease * targetY;
      await page.mouse.move(x, y);
      await page.evaluate(([px, py]) => (window as any).__demoSetCursor(px, py, true), [x, y]);
      const expected = started + (durationMs * i) / steps;
      const wait = expected - performance.now();
      if (wait > 2) await sleep(wait);
    }
    this.x = targetX;
    this.y = targetY;
  }

  async click(page: Page, locator: Locator, opts?: { moveMs?: number; offsetX?: number; offsetY?: number; afterMs?: number }) {
    await locator.waitFor({ state: "visible", timeout: 10_000 });
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    if (!box) throw new Error("Target element has no bounding box");
    const tx = box.x + box.width * (opts?.offsetX ?? 0.5);
    const ty = box.y + box.height * (opts?.offsetY ?? 0.5);
    await this.moveTo(page, tx, ty, opts?.moveMs ?? 520);
    await sleep(110);
    await page.evaluate(([px, py]) => (window as any).__demoPulse(px, py), [tx, ty]);
    await page.mouse.down();
    await sleep(75);
    await page.mouse.up();
    if (opts?.afterMs) await sleep(opts.afterMs);
  }

  async typeInto(page: Page, locator: Locator, text: string, opts?: { moveMs?: number; charDelayMs?: number }) {
    await this.click(page, locator, { moveMs: opts?.moveMs ?? 420, offsetX: 0.25, afterMs: 90 });
    const delay = opts?.charDelayMs ?? 55;
    for (const ch of text) {
      await page.keyboard.type(ch);
      await sleep(delay);
    }
  }
}

function runFfmpeg(args: string[]) {
  const res = spawnSync("ffmpeg", args, { stdio: "inherit" });
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed with status ${res.status}`);
  }
}

function probeDuration(file: string): number {
  const res = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=nk=1:nw=1", file],
    { encoding: "utf8" },
  );
  if (res.error || res.status !== 0) {
    throw new Error(`ffprobe failed on ${file}: ${res.error?.message ?? res.stderr}`);
  }
  const val = Number.parseFloat((res.stdout || "").trim());
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`ffprobe returned no usable duration for ${file}: ${res.stdout}`);
  }
  return val;
}

async function main() {
  const { url: cliUrl, token: cliToken, cashpilotDir, port } = parseArgs();

  let onboardingUrl = cliUrl;
  let setupToken = cliToken;
  let stopServer: (() => Promise<void>) | undefined;

  if (cashpilotDir) {
    const started = await startDemoServer(cashpilotDir, port);
    onboardingUrl = started.onboardingUrl;
    setupToken = started.token;
    stopServer = started.stop;
  }

  if (!onboardingUrl || !setupToken) {
    console.error("Pass either --cashpilot-dir <path> or both --url and --token (or CASHPILOT_SETUP_TOKEN).");
    process.exit(1);
  }

  const workDir = mkdtempSync(join(tmpdir(), "cashpilot-tour-rec-"));
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;

  try {
    browser = await chromium.launch({
      headless: true,
      args: [`--force-device-scale-factor=${SCALE}`],
    });
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: SCALE,
      colorScheme: "dark",
      recordVideo: {
        dir: workDir,
        size: { width: VIEWPORT.width * SCALE, height: VIEWPORT.height * SCALE },
      },
    });
    const recordStart = Date.now();
    await context.addInitScript(OVERLAY_SCRIPT);

    const page = await context.newPage();
    await page.goto(onboardingUrl, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await sleep(300);

    // Capture the poster cleanly before the cursor appears.
    const posterPng = join(workDir, "poster.png");
    await page.screenshot({ path: posterPng });
    await sharp(posterPng)
      .resize(VIEWPORT.width, VIEWPORT.height, { kernel: sharp.kernel.lanczos3 })
      .webp({ quality: 88, effort: 6 })
      .toFile(OUT_POSTER);

    // Trim everything before the settled welcome screen so frame 0 matches the poster.
    const trimStartSec = Math.max(0, (Date.now() - recordStart) / 1000);
    const cursor = new SmoothCursor();

    // Step 1: Welcome
    await sleep(1_500);
    await cursor.show(page, 840, 620);
    await sleep(160);
    await cursor.click(page, page.locator('#step-1 button[data-action="goToStep"]'), {
      moveMs: 600,
      afterMs: 450,
    });

    // Step 2: Owner account
    await page.locator("#step-2.active").waitFor({ state: "visible" });
    await page.evaluate(() => {
      const el = document.getElementById("setup_token") as HTMLInputElement | null;
      if (el) el.type = "password";
    });
    await sleep(500);

    await cursor.typeInto(page, page.locator("#username"), DEMO_USER, { moveMs: 420, charDelayMs: 75 });
    await sleep(220);
    await cursor.typeInto(page, page.locator("#password"), DEMO_PASSWORD, { moveMs: 360, charDelayMs: 48 });
    await sleep(220);
    await cursor.typeInto(page, page.locator("#password_confirm"), DEMO_PASSWORD, { moveMs: 360, charDelayMs: 48 });
    await sleep(220);
    await cursor.typeInto(page, page.locator("#setup_token"), setupToken, { moveMs: 360, charDelayMs: 22 });
    await sleep(450);

    await cursor.click(page, page.locator("#submit-btn"), { moveMs: 460 });

    // Newer installs offer provider sign-up before the Done screen.
    await page.locator("#step-3.active").waitFor({ state: "visible", timeout: 10_000 });
    const skipProviders = page.locator('#step-3 button.btn-ghost[data-action="goToStep"][data-a1="4"]');
    if (await skipProviders.isVisible()) {
      await sleep(1_800);
      await cursor.click(page, skipProviders);
      await page.locator("#step-4.active").waitFor({ state: "visible", timeout: 10_000 });
    }
    await sleep(1_400);
    await cursor.click(page, page.locator('.step.active a[href="/setup"]'), { moveMs: 520 });

    // Add services -> Categories
    await page.waitForURL("**/setup", { timeout: 10_000 });
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await sleep(1_100);

    const categories = page.locator(".category-card");
    await cursor.click(page, categories.nth(0), { moveMs: 540, afterMs: 420 }); // Bandwidth
    await cursor.click(page, categories.nth(1), { moveMs: 460, afterMs: 420 }); // DePIN
    await cursor.click(page, categories.nth(2), { moveMs: 460, afterMs: 550 }); // Storage

    // Advance to Step 2 (Services) so the walkthrough ends on the populated catalog picker.
    await cursor.click(page, page.locator("#wizard-next"), { moveMs: 520, afterMs: 350 });
    await page.locator("#wizard-services .service-card").first().waitFor({ state: "visible", timeout: 10_000 });
    await page.waitForLoadState("networkidle");
    await sleep(1_900);
    await cursor.hide(page);
    await sleep(600);

    const video = page.video();
    await page.close();
    const rawWebm = await video!.path();
    await context.close();

    const rawDuration = probeDuration(rawWebm);
    const durationSec = Math.max(5, (rawDuration > trimStartSec ? rawDuration - trimStartSec : rawDuration) - 0.1);
    const fadeOutStart = Math.max(0, durationSec - 0.6);

    const vf = [
      `scale=${VIEWPORT.width}:${VIEWPORT.height}:flags=lanczos`,
      "fps=30",
      "fade=t=in:st=0:d=0.4",
      `fade=t=out:st=${fadeOutStart.toFixed(2)}:d=0.6`,
    ].join(",");

    runFfmpeg([
      "-y",
      "-ss",
      trimStartSec.toFixed(3),
      "-i",
      rawWebm,
      "-t",
      durationSec.toFixed(3),
      "-an",
      "-vf",
      vf,
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-profile:v",
      "high",
      "-level:v",
      "4.0",
      "-movflags",
      "+faststart",
      OUT_MP4,
    ]);

    const mp4Bytes = statSync(OUT_MP4).size;
    const posterBytes = statSync(OUT_POSTER).size;
    console.log(
      `Wrote ${OUT_MP4} (${(mp4Bytes / 1024).toFixed(0)} KB, ${durationSec.toFixed(1)}s) and ${OUT_POSTER} (${(posterBytes / 1024).toFixed(0)} KB)`,
    );
  } finally {
    if (browser) await browser.close();
    if (stopServer) await stopServer();
    rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
