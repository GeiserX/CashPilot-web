import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LOCALES } from "../src/i18n/locales";
import * as links from "../src/lib/links";

// The docs build every page in every one of the site's locales at /<locale>/
// (a page not translated yet is the English page with a note in that
// language) and keep the English heading ids, so a docs link for a locale only
// changes its base. The Spanish site linked /CashPilot/getting-started/ though
// /CashPilot/es/getting-started/ exists.
const docsFor = (links as any).docsFor as ((locale: string) => typeof links.docs) | undefined;

describe("docs links follow the page's language", () => {
  test("a Spanish page links the Spanish docs, anchors included", () => {
    const es = docsFor?.("es");
    expect(es?.gettingStarted).toBe(`${links.DOCS}/es/getting-started/`);
    expect(es?.arm).toBe(`${links.DOCS}/es/arm/`);
    expect(es?.home).toBe(`${links.DOCS}/es/`);
    expect(es?.unraid).toBe(`${links.DOCS}/es/app-stores/#unraid-community-applications`);
    expect(es?.guide("honeygain")).toBe(`${links.DOCS}/es/guides/honeygain/`);
  });

  test("English keeps the docs root, and links outside the docs stay as they are", () => {
    expect(JSON.stringify(docsFor?.("en"))).toBe(JSON.stringify(links.docs));
    expect(docsFor?.("en").guide("honeygain")).toBe(`${links.DOCS}/guides/honeygain/`);
    expect(docsFor?.("es").signingPolicy).toBe(links.docs.signingPolicy);
  });

  for (const { code } of LOCALES.filter((l) => l.code !== "en"))
    test(`${code} pages link the ${code} docs`, () => {
      expect(docsFor?.(code).home).toBe(`${links.DOCS}/${code}/`);
    });

  test("no page or component links the English docs regardless of its language", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (p.endsWith(".astro")) files.push(p);
      }
    };
    for (const dir of ["components", "layouts", "pages"]) walk(new URL(`../src/${dir}`, import.meta.url).pathname);
    const english = files.filter((f) => /import\s*\{[^}]*\bdocs\b[^}]*\}\s*from\s*"[./]+lib\/links"/.test(readFileSync(f, "utf8")));
    expect(english.map((f) => f.split("/src/")[1])).toEqual([]);
  });
});
