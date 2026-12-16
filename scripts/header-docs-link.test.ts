import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// On a phone (520 px and narrower) the header hid its Docs link, so the
// manual was reachable only from the footer. The link has to stay in the
// header at every width, shrunk to an icon with its name kept for screen
// readers, like the GitHub link.
const header = readFileSync(new URL("../src/components/Header.astro", import.meta.url), "utf8");
const media = (width: number) => header.match(new RegExp(`@media \\(max-width: ${width}px\\) \\{([\\s\\S]*?)\\n  \\}`))?.[1] ?? "";

describe("header: link to the manual on phones", () => {
  test("no phone breakpoint hides the docs link", () => {
    for (const width of [900, 760, 520, 420, 340]) expect(media(width)).not.toMatch(/\.site-nav__docs[\s,{]/);
  });

  test("the docs link has an icon and a label that only hides visually", () => {
    expect(header).toMatch(/<a class="site-nav__link site-nav__docs"[^>]*>\s*<Icon name="book" \/>/);
    expect(header).toContain('<span class="site-nav__docs-label">{t("nav.docs")}</span>');
    expect(media(520)).toMatch(/\.site-nav__docs-label \{[^}]*clip: rect\(0 0 0 0\)/);
    expect(media(520)).not.toMatch(/\.site-nav__docs-label \{[^}]*display: none/);
  });
});
