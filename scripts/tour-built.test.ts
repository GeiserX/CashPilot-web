import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { chromium, type Browser } from "playwright";
import { LOCALES } from "../src/i18n/locales";
import { startServer } from "./serve";

// Checks on the built site, so they run only after `bun run build` (the CI
// test step runs before the build and skips them). The rendered checks need
// a Playwright Chromium, as `bun run overflow` does.
const dist = new URL("../dist/", import.meta.url);
const built = existsSync(new URL("index.html", dist));
if (!built) console.warn("tour-built.test.ts: no dist/; run `bun run build` first. Skipped.");
// All 20 locales have a dictionary, so every locale is built. The screen keys
// are read from src/lib/tour.ts, which imports images Bun cannot load.
const screens = readFileSync(new URL("../src/lib/tour.ts", import.meta.url), "utf8").match(/TOUR_SCREENS = \{ ([^}]+) \}/)![1]!.split(/,\s*/);
const html = (path: string) => readFileSync(new URL(`.${path}index.html`, dist), "utf8");

describe.skipIf(!built)("tour: the whole-screen pages in the build", () => {
  const pages = LOCALES.flatMap((l) => screens.map((key) => `/${l.path ? `${l.path}/` : ""}screens/${key}/`));

  test("every locale has a page for every screen", () => {
    expect(screens).toEqual(["fleet", "catalog", "payouts", "desktop", "android"]);
    expect(pages.length).toBe(100);
    for (const p of pages) expect(existsSync(new URL(`.${p}index.html`, dist))).toBe(true);
  });

  test("each page tells search engines not to index it and names no canonical", () => {
    for (const p of pages) {
      const page = html(p);
      expect(page).toMatch(/<meta name="robots" content="noindex"\s*\/?>/);
      expect(page).not.toMatch(/<link rel="canonical"/);
    }
  });

  test("no sitemap lists a screen page", () => {
    const maps = readdirSync(dist).filter((f) => /^sitemap.*\.xml$/.test(f));
    expect(maps.length).toBeGreaterThan(1);
    const urls = maps.flatMap((f) => [...readFileSync(new URL(f, dist), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!));
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.filter((u) => u.includes("/screens/"))).toEqual([]);
  });
});

// The longest choice names (Russian and Ukrainian) ran past a 320 px screen
// once the choices wrapped onto more lines, because each name kept to one line.
describe.skipIf(!built)("tour: the screen choices on a 320 px phone", () => {
  let browser: Browser;
  let server: ReturnType<typeof startServer>;
  beforeAll(async () => {
    server = startServer(0);
    browser = await chromium.launch();
  });
  afterAll(async () => {
    await browser?.close();
    server?.stop(true);
  });

  for (const locale of ["ru", "uk"]) {
    test(`${locale}: the page and all five choices fit`, async () => {
      const ctx = await browser.newContext({ viewport: { width: 320, height: 800 }, colorScheme: "dark" });
      const page = await ctx.newPage();
      await page.goto(`http://localhost:${server.port}/${locale}/`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(() => ({
        cw: document.documentElement.clientWidth,
        sw: document.documentElement.scrollWidth,
        labels: Array.from(document.querySelectorAll<HTMLElement>(".sw__tabs label")).map((l) => {
          const b = l.getBoundingClientRect();
          return { text: l.textContent!.trim(), left: b.left, right: b.right };
        }),
      }));
      await ctx.close();
      expect(r.cw).toBe(320);
      expect(r.sw).toBe(320);
      expect(r.labels.length).toBe(5);
      for (const l of r.labels) {
        expect({ label: l.text, inside: l.left >= 0 && l.right <= r.cw }).toEqual({ label: l.text, inside: true });
      }
    }, 60000);
  }
});
