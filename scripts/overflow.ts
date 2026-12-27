// Run `bun run build` first. Opens every page at common phone, tablet and
// desktop widths and fails when any page is wider than the screen, which makes
// it scroll sideways. Then it sweeps the shared header through every width
// from 320 to 1440 px, one pixel at a time, in a left-to-right and a
// right-to-left language: each header breakpoint changes what the header
// shows, and a control that no longer fits just past one stays hidden from a
// short list of widths. HEADER_SWEEP=0 skips the sweep.
import { chromium } from "playwright";
import { startServer } from "./serve";

const server = startServer(0);
const base = `http://localhost:${server.port}`;
const routes = process.env.ROUTES?.split(",") ?? ["/", "/download/", "/download/windows/", "/download/macos/", "/download/linux/", "/download/docker/", "/download/android/", "/security/", "/referrals/", "/hardware/", "/vps/", "/proxies/", "/cash-out/", "/pulse/", "/secure-setup/", "/is-this-a-botnet/", "/privacy/", "/disclaimer/", "/nope/"];
// 341, 361, 381, 421, 521, 761, 801 and 901 are the first widths past a
// header breakpoint (now or before), and 430 a common phone between two.
const widths = [320, 341, 360, 361, 375, 380, 381, 390, 414, 420, 421, 430, 520, 521, 760, 761, 768, 800, 801, 900, 901, 1024, 1440];
const browser = await chromium.launch();
const bad: string[] = [];
for (const width of widths) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark", userAgent: process.env.PW_UA });
  for (const route of routes) {
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: "networkidle" });
    const { sw, cw, culprits } = await page.evaluate(() => {
      const cw = document.documentElement.clientWidth;
      const culprits = Array.from(document.querySelectorAll("body *"))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.right > cw + 1 && !el.closest(".table-wrap, pre, [hidden]");
        })
        .slice(0, 3)
        .map((el) => `${el.tagName.toLowerCase()}.${(el as HTMLElement).className}`.slice(0, 80));
      return { sw: document.documentElement.scrollWidth, cw, culprits };
    });
    if (sw > cw) bad.push(`${width} ${route}: scrollWidth ${sw} > ${cw} ${culprits.join(" | ")}`);
    await page.close();
  }
  await ctx.close();
}
if (bad.length === 0) console.log(`no sideways overflow at ${widths.join(", ")} px`);

// The header sweep: one page per language, resized a pixel at a time. At each
// width the document must not scroll sideways and every header control must
// sit inside the screen on both edges (a right-to-left page overflows to the
// left, where scrollWidth alone can miss it).
const sweepFrom = 320, sweepTo = 1440;
const sweepBad: string[] = [];
if (process.env.HEADER_SWEEP !== "0") {
  const ctx = await browser.newContext({ viewport: { width: sweepFrom, height: 900 }, colorScheme: "dark", userAgent: process.env.PW_UA });
  for (const route of (process.env.HEADER_ROUTES ?? "/,/ar/").split(",")) {
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    let worst = { width: 0, over: 0 };
    for (let width = sweepFrom; width <= sweepTo; width++) {
      await page.setViewportSize({ width, height: 900 });
      const r = await page.evaluate(() => {
        const cw = document.documentElement.clientWidth;
        const sw = document.documentElement.scrollWidth;
        const out = Array.from(document.querySelectorAll<HTMLElement>(".site-header .brand, .site-header .site-nav > *"))
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && (r.left < -0.5 || r.right > cw + 0.5))
          .map(({ el, r }) => `${el.className.split(" ").find((c) => c.startsWith("site-nav__") || c === "brand" || c === "lang") ?? el.tagName} ${Math.round(r.left)}..${Math.round(r.right)}`);
        return { cw, sw, out };
      });
      const over = Math.max(r.sw - r.cw, 0);
      if (over > worst.over) worst = { width, over };
      if (r.sw > r.cw || r.out.length) sweepBad.push(`header ${route} at ${width}: scrollWidth ${r.sw} > ${r.cw} ${r.out.join(" | ")}`);
    }
    console.log(`header sweep ${route}: ${sweepTo - sweepFrom + 1} widths, ${sweepBad.filter((l) => l.startsWith(`header ${route} `)).length} too wide${worst.over ? `, worst +${worst.over} px at ${worst.width}` : ""}`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
server.stop(true);
const all = [...bad, ...sweepBad];
if (all.length) console.log(all.join("\n"));
process.exit(all.length ? 1 : 0);
