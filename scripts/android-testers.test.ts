import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// The Android panel said "Not on Google Play" while the app was in a closed
// test there. The panel now asks for testers, and every locale has to say the
// same: a translation left behind would tell its readers the opposite.
describe("download page: Google Play test", () => {
  for (const { code } of LOCALES) {
    test(code, () => {
      const { stores, test: block } = JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8")).download.android;
      expect(stores).toContain("F-Droid");
      expect(stores).not.toContain("Google Play");
      expect(block.step1).toContain('href="{group}"');
      expect(block.step2).toContain('href="{test}"');
      expect(block.step3).toContain('href="{store}"');
      expect(block.stay).toContain('href="{issues}"');
      expect(block.stay).toContain("14");
      expect(block.differs).toMatch(/10.*19/);
    });
  }
});
