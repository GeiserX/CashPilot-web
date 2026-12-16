import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// Checks the built Provider Pulse pages against src/data/snapshot.json.
// A live build merges live receipts and ratings over the snapshot, so this suite
// runs only when dist/ itself was produced by an offline build (`CASHPILOT_OFFLINE=1
// bun run build`), verified via the git-ignored .astro/build-source.json marker
// written by astro.config.mjs. The CI test step runs before the build and skips it.
const dist = new URL("../dist/", import.meta.url);
const marker = new URL("../.astro/build-source.json", import.meta.url);
const built = existsSync(new URL("pulse/index.html", dist));
const offlineBuild = (() => {
  if (!existsSync(marker)) return false;
  try {
    return JSON.parse(readFileSync(marker, "utf8")).offline === true;
  } catch {
    return false;
  }
})();
if (!built) console.warn("pulse-built.test.ts: no dist/; run `CASHPILOT_OFFLINE=1 bun run build` first. Skipped.");
else if (!offlineBuild) console.warn("pulse-built.test.ts: dist/ was not built with CASHPILOT_OFFLINE=1; skipping snapshot comparison.");

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
type SnapshotService = { slug: string; status: string; payoutRecord?: string };
const data = JSON.parse(read("../src/data/snapshot.json")) as {
  projectPayouts: string[];
  services: SnapshotService[];
};
const receipts = new Set<string>(data.projectPayouts);
const liveServices = data.services.filter((s) => s.status === "active" || s.status === "beta");

const text = (html: string) =>
  html.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/✓/g, "").replace(/\s+/g, " ").trim();
function row(page: string, slug: string): string[] {
  const tr = page.match(new RegExp(`<tr[^>]*id="pulse-${slug}"[^>]*>([\\s\\S]*?)</tr>`))?.[1];
  if (!tr) throw new Error(`no row for ${slug}`);
  return [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]!));
}

describe.skipIf(!built || !offlineBuild)("Provider Pulse in the build: rating and dated receipt per row", () => {
  test("snapshot exercises both verified and unconfirmed good-rated rows", () => {
    const withReceipt = liveServices.filter((s) => receipts.has(s.slug));
    const goodWithoutReceipt = liveServices.filter((s) => (s.payoutRecord ?? "unknown") === "good" && !receipts.has(s.slug));
    expect(withReceipt.length).toBeGreaterThan(0);
    expect(goodWithoutReceipt.length).toBeGreaterThan(0);
  });

  for (const { code, path } of LOCALES)
    test(`${code}: every live row matches snapshot rating and dated-receipt state`, () => {
      const p = JSON.parse(read(`../src/i18n/${code}.json`)).pulse;
      const page = readFileSync(new URL(`./${path ? `${path}/` : ""}pulse/index.html`, dist), "utf8");
      expect(text(page)).toContain(text(p.scope.projectPayout));
      for (const s of liveServices) {
        const [ratingCell, projectCell] = row(page, s.slug);
        const expectedRating = p.status[s.payoutRecord ?? "unknown"];
        const expectedProject = receipts.has(s.slug) ? p.projectPayout.verified : p.projectPayout.unconfirmed;
        expect({ slug: s.slug, rating: ratingCell, project: projectCell }).toEqual({
          slug: s.slug,
          rating: expectedRating,
          project: expectedProject,
        });
      }
    });
});
