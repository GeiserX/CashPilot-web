import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// Provider Pulse has two kinds of evidence side by side: the catalog's payout
// rating (which can rest on user reports) and whether the project itself has
// a dated receipt from the provider. Both said "verified", so "Verified paying"
// next to "No record" read as a contradiction. The rating label must not claim
// verification, and the introduction must name the project column and its
// values, so a reader can tell the two apart. The project column only knows
// published receipt dates: a provider that settles to the project
// automatically but has no confirmed receipt date (MystNodes) shows "No dated
// receipt", so that value must not claim there is no payment at all.
const dicts = Object.fromEntries(
  LOCALES.map(({ code }) => [code, JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8")).pulse]),
);
const dict = (code: string) => dicts[code];

describe("Provider Pulse: two kinds of evidence", () => {
  test("the English labels say what each column knows", () => {
    const p = dict("en");
    expect(p.table.status).toBe("Payout rating");
    expect(p.status.good).toBe("Payouts arrive");
    expect(p.table.projectPayout).toBe("Paid CashPilot Club");
    expect(p.projectPayout.verified).toBe("Received");
    expect(p.projectPayout.unconfirmed).toBe("No dated receipt");
  });

  test("the English introduction defines both project values by the receipt date", () => {
    const scope = dict("en").scope.projectPayout;
    expect(scope).toContain('"Received" means the project has published a confirmed receipt date.');
    expect(scope).toContain('"No dated receipt" means no such date is listed, even if the project has reported automatic settlements.');
    expect(scope).toContain('a provider can show "Payouts arrive" without a dated receipt.');
    expect(scope).not.toMatch(/no payment|none on record|has none/i);
  });

  test("no English text calls the two fields a verification status", () => {
    const p = dict("en");
    for (const text of [p.description, p.lead, p.table.caption, p.status.good, p.table.status]) expect(text).not.toMatch(/verif/i);
    for (const text of [p.description, p.lead, p.table.caption]) {
      expect(text).toMatch(/payout rating/i);
      expect(text).toMatch(/dated receipt/i);
    }
  });

  for (const { code } of LOCALES)
    test(`${code}: the introduction names the project column, its values and the rating label`, () => {
      const p = dict(code);
      for (const label of [p.table.projectPayout, p.projectPayout.verified, p.projectPayout.unconfirmed, p.status.good])
        expect(p.scope.projectPayout).toContain(label);
    });
});
