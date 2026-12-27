// @ts-check
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { LOCALES } from "./src/i18n/locales.ts";

// Only locales with a translation file are built, so only they go in the sitemap.
const built = new Set(readdirSync(new URL("./src/i18n/", import.meta.url)).map((f) => f.replace(/\.json$/, "")));
const sitemapLocales = Object.fromEntries(
  LOCALES.filter((l) => built.has(l.code)).map((l) => [l.path || "en", l.code]),
);

// Records whether dist/ was built offline from snapshot.json (kept under git-ignored .astro/, never shipped in dist/).
const recordBuildSource = {
  name: "record-build-source",
  hooks: {
    "astro:build:done": () => {
      const dir = new URL("./.astro/", import.meta.url);
      mkdirSync(dir, { recursive: true });
      writeFileSync(new URL("build-source.json", dir), JSON.stringify({ offline: process.env.CASHPILOT_OFFLINE === "1" }) + "\n");
    },
  },
};

export default defineConfig({
  site: "https://cashpilot.club",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
    inlineStylesheets: "auto",
  },
  devToolbar: { enabled: false },
  integrations: [
    recordBuildSource,
    sitemap({
      // /en/... and /zh-cn/... only redirect, the 404 page is not a page to list,
      // and the /screens/<key>/ pages (noindex) only show a home page screenshot whole.
      filter: (page) =>
        !/^\/(en|zh-cn)\//.test(new URL(page).pathname) && !/\/404\/?$/.test(page) && !/\/screens\//.test(new URL(page).pathname),
      i18n: { defaultLocale: "en", locales: sitemapLocales },
    }),
  ],
});
