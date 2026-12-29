import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";

// Runs on the built site, so CI skips it before the build, like tour-built.test.ts.
const dist = new URL("../dist/", import.meta.url);
const pages = [{ path: "", film: "takeoff" }];

describe.skipIf(!existsSync(new URL("index.html", dist)))("films in the build", () => {
  for (const { path, film } of pages)
    for (const locale of ["", "es/", "ar/"])
      test(`/${locale}${path} shows ${film} and loads only its poster`, () => {
        const html = readFileSync(new URL(`${locale}${path}index.html`, dist), "utf8");
        const tag = html.match(new RegExp(`<video[^>]*film-${film}-poster[^>]*>`))?.[0] ?? "";
        expect(tag).toContain('preload="none"');
        expect(tag).toContain("controls");
        expect(tag).not.toContain("autoplay");
        expect(html).toContain(`/media/film-${film}.mp4`);
        expect(statSync(new URL(`media/film-${film}.mp4`, dist)).size).toBeLessThan(10_000_000);
        expect(statSync(new URL(`media/film-${film}-poster.webp`, dist)).size).toBeLessThan(150_000);
      });
});
