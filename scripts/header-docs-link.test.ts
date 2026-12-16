import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// On a phone (520 px and narrower) the header hid its Docs link, so the
// manual was reachable only from the footer. The link has to stay in the
// header at every width, shrunk to an icon with its name kept for screen
// readers, like the GitHub link. The extra icon must not push Download past
// the screen's edge: `bun run overflow` sweeps the rendered header through
// every width from 320 to 1440 px in English and Arabic; these tests pin the
// rules that sweep depends on.
const header = readFileSync(new URL("../src/components/Header.astro", import.meta.url), "utf8");
const media = (width: number) => header.match(new RegExp(`@media \\(max-width: ${width}px\\) \\{([\\s\\S]*?)\\n  \\}`))?.[1] ?? "";
const breakpoints = [...header.matchAll(/@media \(max-width: (\d+)px\)/g)].map((m) => Number(m[1]));
// The selector list of the rule that declares `prop` inside one media block.
const ruleWith = (block: string, prop: RegExp) =>
  [...block.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => prop.test(m[2]!)).map((m) => m[1]!.replace(/\/\*[\s\S]*?\*\//g, "").trim());
const hiddenVisually = (block: string) => ruleWith(block, /clip: rect\(0 0 0 0\)/).join(",");
const notDisplayed = (block: string) => ruleWith(block, /display: none/).join(",");

describe("header: link to the manual on phones", () => {
  test("the breakpoints are the ones this test covers", () => {
    expect(breakpoints.sort((a, b) => b - a)).toEqual([900, 800, 520, 380, 360]);
  });

  test("no breakpoint hides the docs link or its icon", () => {
    for (const width of breakpoints) {
      expect(notDisplayed(media(width))).not.toMatch(/\.site-nav__docs(?![\w-])/);
      expect(notDisplayed(media(width))).not.toMatch(/\.site-nav__docs[^,]*\.icon/);
      expect(ruleWith(media(width), /visibility: hidden|tabindex/).join(",")).not.toMatch(/\.site-nav__docs/);
    }
  });

  test("the docs link has an icon and a label that only hides visually", () => {
    expect(header).toMatch(/<a class="site-nav__link site-nav__docs" href=\{docs\.home\}>\s*<Icon name="book" \/>/);
    expect(header).toContain('<span class="site-nav__docs-label">{t("nav.docs")}</span>');
    expect(header).not.toMatch(/site-nav__docs"[^>]*(tabindex|aria-hidden)/);
    for (const width of breakpoints) expect(notDisplayed(media(width))).not.toMatch(/\.site-nav__docs-label/);
  });

  test("through 800 px the header is icons only: no labels, no stars, a compact Download", () => {
    const block = media(800);
    for (const label of ["gh-label", "docs-label", "download-label"]) expect(hiddenVisually(block)).toContain(`.site-nav__${label}`);
    expect(notDisplayed(block)).toContain(".site-nav__stars");
    expect(ruleWith(block, /padding-inline: 0\.7rem/)).toContain(".site-nav__download");
  });

  test("through 380 px the links tighten and the brand shrinks, but every control stays", () => {
    const block = media(380);
    expect(ruleWith(block, /padding-inline: 0\.4rem/)).toContain(".site-nav__link");
    expect(ruleWith(block, /font-size: 0\.95rem/)).toContain(".brand__name");
    expect(notDisplayed(block)).toBe("");
    expect(hiddenVisually(block)).toBe("");
  });

  test("through 360 px only the brand's text hides; the logo link keeps its name", () => {
    expect(notDisplayed(media(360))).toBe(".brand__name");
    expect(header).toMatch(/<a class="brand" href=\{t\.href\("\/"\)\} aria-label=\{t\("nav\.home"\)\}>/);
  });
});
