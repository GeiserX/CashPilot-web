import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

// Each tour screen links to the whole screen. It linked the bare 2880 px image,
// which a phone fits to its width: the whole Fleet screen opened about 393 px
// wide, smaller than the crop above it. The link has to open a page that shows
// the screen at a readable width and lets the visitor scroll sideways.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const tour = read("../src/components/Tour.astro");
const viewerPath = new URL("../src/pages/[...locale]/screens/[shot].astro", import.meta.url);

describe("tour: whole screen on a phone", () => {
  test("a tour screen links to its screen page, not to the bare image", () => {
    expect(tour).not.toMatch(/href=\{s\.full\}/);
    expect(tour).toContain("href={t.href(`/screens/${s.key}/`)}");
  });

  test("the screen page keeps a wide screen at least 960 CSS px wide in a sideways scroller", () => {
    expect(existsSync(viewerPath)).toBe(true);
    const viewer = readFileSync(viewerPath, "utf8");
    const min = Number(viewer.match(/--min: (\d+)px/)?.[1] ?? 0);
    expect(min).toBeGreaterThanOrEqual(960);
    expect(viewer).toMatch(/\.screen__scroll \{[^}]*overflow-x: auto/);
    // The site caps every image at max-width: 100%; the screen has to lift that cap to stay wide.
    expect(viewer).toMatch(/\.screen__scroll img \{[^}]*width: max\(100%, var\(--min\)\);[^}]*max-width: none/);
    // Base writes the robots noindex tag only when the prop is true; a bare
    // `noindex` or `noindex={true}` passes, `noindex={false}` does not.
    expect(viewer).toMatch(/<Base\b[^>]*\snoindex(=\{true\})?[\s>]/);
  });
});
