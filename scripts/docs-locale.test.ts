import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LOCALES } from "../src/i18n/locales";
import { DOCS, docs, docsFor } from "../src/lib/links";
import snapshot from "../src/data/snapshot.json";
import { renderPage } from "./render-page";

// Set CASHPILOT_DOCS_DIR to CashPilot's generated site/ directory to check
// paths against the case-sensitive sitemaps and anchors against the HTML.
const site = process.env.CASHPILOT_DOCS_DIR;
const live = snapshot.services.filter((s) => s.status === "active" || s.status === "beta");

for (const locale of LOCALES) {
  const { code } = locale;
  const base = code === "en" ? DOCS : `${DOCS}/${code}`;
  const links = docsFor(code);

  test(`${code} renders localized Docker and home links`, async () => {
    expect(links.home).toBe(`${base}/`);
    expect(links.signingPolicy).toBe(docs.signingPolicy);
    expect(links.guide("honeygain")).toBe(`${base}/guides/honeygain/`);
    const docker = await renderPage("docker", locale);
    for (const target of ["getting-started/", "arm/", "app-stores/#unraid-community-applications",
      "app-stores/#truenas-scale", "app-stores/#casaos", "fleet/"]) {
      expect(docker).toContain(`href="${base}/${target}"`);
    }
    const home = await renderPage("home", locale);
    for (const html of [docker, home]) {
      const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]!).filter((u) => u.startsWith(DOCS + "/"));
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) expect(href.startsWith(base + "/")).toBe(true);
    }
  }, 300_000);

  if (site) test(`${code} docs targets exist in the generated site`, () => {
    const dir = code === "en" ? site : join(site, code);
    const sitemap = readFileSync(join(dir, "sitemap.xml"), "utf8");
    const urls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
    const targets = Object.values(links).filter((u): u is string => typeof u === "string" && u !== links.signingPolicy);
    targets.push(...live.map(({ slug }) => links.guide(slug)));
    const pages = new Map<string, string>();
    for (const target of targets) {
      const [url, id] = target.split("#");
      expect(url!.startsWith(base + "/")).toBe(true);
      expect(urls.has(url!), target).toBe(true);
      if (id) {
        const path = join(dir, url!.slice(base.length), "index.html");
        if (!pages.has(path)) pages.set(path, readFileSync(path, "utf8"));
        expect(pages.get(path), target).toContain(`id="${id}"`);
      }
    }
  }, 240_000);
}
