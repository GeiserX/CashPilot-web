import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";
import * as links from "../src/lib/links";

// "You stay in control" on the home page says a guide shows how to remove
// CashPilotClub completely. The guide exists (docs /uninstall/), so the
// sentence has to link it.
const stop = (code: string) =>
  JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8")).home.control.stop.text as string;
const page = readFileSync(new URL("../src/pages/[...locale]/index.astro", import.meta.url), "utf8");

describe("home page: removal guide", () => {
  test("the docs removal guide has a link and the home page fills it in", () => {
    expect((links.docs as Record<string, unknown>).uninstall).toBe(`${links.DOCS}/uninstall/`);
    expect(page).toContain("uninstallUrl: docs.uninstall");
  });

  for (const { code } of LOCALES)
    test(`${code} links the guide it mentions`, () => {
      expect(stop(code)).toMatch(/<a href="\{uninstallUrl\}">[^<]+<\/a>/);
    });
});
