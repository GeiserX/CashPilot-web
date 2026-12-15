import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// The home page offers "Raspberry Pi" as a platform, but the download page's
// picker showed only Windows, macOS, Linux, Android and "Docker / Server", so
// the Pi disappeared as a named choice. The Docker tile is where a Pi goes, so
// it has to name the Pi.
const dicts = Object.fromEntries(
  LOCALES.map(({ code }) => [code, JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8"))]),
);
const dict = (code: string) => dicts[code];

describe("download picker: Raspberry Pi", () => {
  for (const { code } of LOCALES)
    test(`${code}: the Docker tile names the Raspberry Pi`, () => {
      const d = dict(code);
      expect(d.download.tiles.docker.hint).toContain(d.home.platforms.pi);
    });
});
