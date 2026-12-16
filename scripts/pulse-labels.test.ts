import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// Provider Pulse has two kinds of evidence side by side: the catalog's payout
// rating (which can rest on user reports) and whether the project itself was
// paid. Both said "verified", so "Verified paying" next to "No record" read as a
// contradiction. The rating label must not claim verification, and the
// introduction must name the project column and its values, so a reader can
// tell the two apart.
const dicts = Object.fromEntries(
  LOCALES.map(({ code }) => [code, JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8")).pulse]),
);
const dict = (code: string) => dicts[code];

describe("Provider Pulse: two kinds of evidence", () => {
  test("the rating label does not say verified", () => {
    const p = dict("en");
    expect(p.status.good).not.toMatch(/verif/i);
    expect(p.table.status).toMatch(/rating/i);
  });

  for (const { code } of LOCALES)
    test(`${code}: the introduction names the project column, its values and the rating label`, () => {
      const p = dict(code);
      for (const label of [p.table.projectPayout, p.projectPayout.verified, p.projectPayout.unconfirmed, p.status.good])
        expect(p.scope.projectPayout).toContain(label);
    });
});
