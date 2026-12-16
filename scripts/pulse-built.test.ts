import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// Checks the built Provider Pulse pages, so it runs only after `bun run build`
// (the CI test step runs before the build and skips it). The expected values
// come from the data the build read: the committed snapshot, which an offline
// build (CASHPILOT_OFFLINE=1) uses as it is.
const dist = new URL("../dist/", import.meta.url);
const built = existsSync(new URL("pulse/index.html", dist));
if (!built) console.warn("pulse-built.test.ts: no dist/; run `bun run build` first. Skipped.");

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const snapshot = JSON.parse(read("../src/data/snapshot.json"));
// The project's dated receipts: in the snapshot once the build reads the
// published payout record, else in the older committed list.
const receipts: string[] = snapshot.projectPayouts ?? (existsSync(new URL("../src/data/project-payouts.json", import.meta.url)) ? JSON.parse(read("../src/data/project-payouts.json")) : []);
const rating = (slug: string): string => snapshot.services.find((s: { slug: string }) => s.slug === slug)?.payoutRecord ?? "unknown";

const text = (html: string) =>
  html.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/✓/g, "").replace(/\s+/g, " ").trim();
function row(page: string, slug: string): string[] {
  const tr = page.match(new RegExp(`<tr[^>]*id="pulse-${slug}"[^>]*>([\\s\\S]*?)</tr>`))?.[1];
  if (!tr) throw new Error(`no row for ${slug}`);
  return [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]!));
}

// MystNodes settles to the project's wallet automatically, but the payout
// record lists no confirmed receipt date for it. Honeygain has one. Earn.fm's
// good rating rests on reports alone.
const cases = [
  { slug: "mysterium", why: "settlements but no dated receipt", receipt: false },
  { slug: "honeygain", why: "a dated receipt", receipt: true },
  { slug: "earnfm", why: "a good rating from reports only", receipt: false },
];

describe.skipIf(!built)("Provider Pulse in the build: rating and dated receipt per row", () => {
  test("the data behind the three cases is what they describe", () => {
    for (const c of cases) expect({ slug: c.slug, rating: rating(c.slug) }).toEqual({ slug: c.slug, rating: "good" });
    expect(receipts).not.toContain("mysterium");
    expect(receipts).not.toContain("earnfm");
    // The standalone branch predates the published payout record and has no
    // receipts at all; once the record is read, Honeygain is in it.
    if (receipts.length) expect(receipts).toContain("honeygain");
  });

  for (const { code, path } of LOCALES)
    test(`${code}: MystNodes, Honeygain and Earn.fm rows`, () => {
      const p = JSON.parse(read(`../src/i18n/${code}.json`)).pulse;
      const page = readFileSync(new URL(`./${path ? `${path}/` : ""}pulse/index.html`, dist), "utf8");
      expect(text(page)).toContain(text(p.scope.projectPayout));
      for (const c of cases) {
        const [ratingCell, projectCell] = row(page, c.slug);
        expect({ slug: c.slug, rating: ratingCell }).toEqual({ slug: c.slug, rating: p.status.good });
        const has = receipts.includes(c.slug);
        expect({ slug: c.slug, project: projectCell }).toEqual({ slug: c.slug, project: has ? p.projectPayout.verified : p.projectPayout.unconfirmed });
      }
      if (code === "en") {
        expect(row(page, "mysterium").slice(0, 2)).toEqual(["Payouts arrive", "No dated receipt"]);
        expect(row(page, "earnfm").slice(0, 2)).toEqual(["Payouts arrive", "No dated receipt"]);
        if (receipts.length) expect(row(page, "honeygain").slice(0, 2)).toEqual(["Payouts arrive", "Received"]);
      }
    });
});
