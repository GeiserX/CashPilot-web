import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";
import * as links from "../src/lib/links";

// The Raspberry Pi row says "A Pi 3, 4 or 5 with Docker" but never said where
// to get Docker ready. The getting-started guide's Prerequisites section does:
// Docker with the Compose plugin (and its minimum version), how to add the
// plugin to a bare Docker Engine on Linux, and the RAM it needs.
const pi = (code: string) =>
  JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8")).download.homelab.items.pi as Record<string, string>;

describe("Raspberry Pi row: getting Docker", () => {
  test("links the getting-started guide's Prerequisites section", () => {
    expect((links.docs as Record<string, unknown>).prerequisites).toBe(`${links.DOCS}/getting-started/#prerequisites`);
  });

  for (const { code } of LOCALES)
    test(`${code} points to the prerequisites before the Docker commands`, () => {
      const line = pi(code).prereq;
      expect(line).toBeString();
      expect(line).toContain('href="{url}"');
    });
});
