import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";
import { startServer } from "./serve";

// The home questions open from a link to their anchor, checked in a browser on
// the built site, so this runs only after `bun run build` (the CI test step
// runs before the build and skips it). It needs a Playwright Chromium, as
// `bun run overflow` does.
const built = existsSync(new URL("../dist/index.html", import.meta.url));
if (!built) console.warn("slowdown-built.test.ts: no dist/; run `bun run build` first. Skipped.");

describe.skipIf(!built)("home questions open from a link", () => {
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

  const open = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll<HTMLDetailsElement>("details.faq__item")).filter((d) => d.open).map((d) => d.id));
  async function visit(path: string) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, colorScheme: "dark" });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`http://localhost:${server.port}${path}`, { waitUntil: "load" });
    return { ctx, page, errors };
  }

  for (const prefix of ["/", "/es/", "/ar/"])
    test(`${prefix}#faq-slow opens that answer and only that one`, async () => {
      const { ctx, page, errors } = await visit(`${prefix}#faq-slow`);
      expect(await open(page)).toEqual(["faq-slow"]);
      expect(errors).toEqual([]);
      await ctx.close();
    }, 60000);

  test("a malformed fragment throws nothing, and a later valid one still opens", async () => {
    const { ctx, page, errors } = await visit("/#bad%");
    expect(await open(page)).toEqual([]);
    await page.evaluate(() => new Promise<void>((done) => {
      addEventListener("hashchange", () => setTimeout(done, 0), { once: true });
      location.hash = "#faq-slow";
    }));
    expect(await open(page)).toEqual(["faq-slow"]);
    expect(errors).toEqual([]);
    await ctx.close();
  }, 60000);

  test("a same-page change to another question opens it too", async () => {
    const { ctx, page, errors } = await visit("/");
    expect(await open(page)).toEqual([]);
    const ids = await page.evaluate(() => Array.from(document.querySelectorAll("details.faq__item")).map((d) => d.id));
    const other = ids.find((id) => id !== "faq-slow")!;
    await page.evaluate((id) => new Promise<void>((done) => {
      addEventListener("hashchange", () => setTimeout(done, 0), { once: true });
      location.hash = `#${id}`;
    }), other);
    expect(await open(page)).toEqual([other]);
    expect(errors).toEqual([]);
    await ctx.close();
  }, 60000);
});
