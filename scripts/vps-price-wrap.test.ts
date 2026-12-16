import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// On a phone the VPS hosts table squeezed the price column to about 82 px, so
// "€4.40 a month" broke over three lines. The price and its period have to stay
// on one line; the table already scrolls sideways when it is too wide.
const page = readFileSync(new URL("../src/pages/[...locale]/vps.astro", import.meta.url), "utf8");

describe("VPS hosts table: prices", () => {
  test("the price cell has its own class", () => {
    expect(page).toMatch(/<td\s+class="vps__price"\s+set:html=\{t\(h\.per === "year"/);
  });
  test("the price cell does not wrap", () => {
    expect(page).toMatch(/\.vps__hosts \.vps__price \{[^}]*white-space: nowrap/);
  });
});
