import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// "Will it slow down my internet?" is answered only in the Questions list far
// down the home page. A worried visitor reads "Is this a botnet?", which warns
// that a provider may throttle the connection, so that page has to lead to the
// answer, and the answer needs an address that opens it.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const home = read("../src/pages/[...locale]/index.astro");
const botnet = read("../src/pages/[...locale]/is-this-a-botnet.astro");
// Read every file before the tests run: reads on a busy disk can outlast a test's timeout.
const dicts = Object.fromEntries(LOCALES.map(({ code }) => [code, JSON.parse(read(`../src/i18n/${code}.json`))]));
const dict = (code: string) => dicts[code];
// Source hash of each translated key; this marker means "not translated yet, shows English".
const UNTRANSLATED = "e3b0c44298fc";
const hashes = Object.fromEntries(
  LOCALES.filter(({ code }) => code !== "en").map(({ code }) => [code, JSON.parse(read(`../i18n/source-hashes/${code}.json`))]),
);

describe("the slowdown answer is reachable from the botnet page", () => {
  test("each home question has a stable anchor, and the slowdown question is still there", () => {
    expect(home).toContain('<details class="faq__item" id={`faq-${k}`}>');
    expect(dict("en").home.faq.items.slow.q).toBe("Will it slow down my internet?");
  });

  test("a link to a home question opens its answer", () => {
    expect(home).toMatch(/closest\("details\.faq__item"\)/);
    expect(home).toContain('addEventListener("hashchange"');
    // A malformed fragment such as /#bad% makes decodeURIComponent throw. The
    // handler has to catch that, or the page script stops before the listener
    // registers and no later fragment opens. scripts/slowdown-built.test.ts
    // checks this in a browser.
    expect(home).toMatch(/try \{\s*id = decodeURIComponent\(location\.hash\.slice\(1\)\);\s*\} catch \{\s*return;\s*\}/);
  });

  test("the botnet page says bandwidth apps can slow the connection, not that it will be slower", () => {
    const en = dict("en").botnet.you.items.speed as string;
    expect(en.startsWith("Bandwidth apps can slow your connection")).toBe(true);
    expect(en).not.toMatch(/expect a slower/i);
    expect(dict("es").botnet.you.items.speed.startsWith("Las apps de ancho de banda pueden ralentizar tu conexión")).toBe(true);
    // A locale still marked untranslated shows the English line; once its hash
    // is stamped, it must carry its own translation, not stale English.
    for (const { code } of LOCALES) {
      if (code === "en" || code === "es") continue;
      const text = dict(code).botnet.you.items.speed;
      if (hashes[code]["botnet.you.items.speed"] === UNTRANSLATED) expect(text).toBe(en);
      else expect(text).not.toBe(en);
    }
  });

  test("the botnet page fills in the address of the home answer", () => {
    expect(botnet).toContain('slowUrl: `${t.href("/")}#faq-slow`');
  });

  for (const { code } of LOCALES)
    test(`${code}: "What you can do" links the slowdown answer`, () => {
      const items = Object.values(dict(code).botnet.you.items) as string[];
      expect(items.some((s) => s.includes('<a href="{slowUrl}">'))).toBe(true);
    });
});
