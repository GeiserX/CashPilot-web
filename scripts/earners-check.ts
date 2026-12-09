// Checks the built earner pages in dist/ (run after `bun run build`):
//
// - /earners/ and /es/earners/ list the same earners, and each one has a page
//   in both locales;
// - every JSON-LD block parses, has the types plan §5.2.7 C names, and never
//   carries an aggregateRating;
// - every page has its canonical link and reciprocal hreflang links for en,
//   es and x-default, and no hreflang for a locale it does not exist in;
// - every internal link and every asset on these pages resolves to a file in dist/;
// - every page is in the sitemap;
// - no retired referral code is left, and no catalog markup shows as text;
// - a compose or pay target (src/lib/earner-seo.ts) has its FAQPage, its
//   compose file or pay section, and Docker Compose in its title.
//
// Exit 1 on any failure, with each problem listed.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { COMPOSE_TARGETS } from "../src/lib/earner-targets";
import { earnerPay } from "../src/data/earner-pay";

const SITE = "https://cashpilot.club";
const dist = new URL("../dist/", import.meta.url).pathname;
const RETIRED = ["awk6-j1z0"];
const errors: string[] = [];
const fail = (where: string, what: string) => errors.push(`${where}: ${what}`);

const slugsIn = (dir: string) =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
const en = slugsIn(join(dist, "earners"));
const es = slugsIn(join(dist, "es/earners"));
if (!en.length) fail("dist/earners", "no provider pages; run bun run build first");
for (const s of en.filter((x) => !es.includes(x))) fail(`/earners/${s}/`, "has no Spanish page");
for (const s of es.filter((x) => !en.includes(x))) fail(`/es/earners/${s}/`, "has no English page");

const pages = [
  "/earners/",
  "/es/earners/",
  ...en.map((s) => `/earners/${s}/`),
  ...es.map((s) => `/es/earners/${s}/`),
];

const fileFor = (path: string) => {
  const clean = decodeURI(path.split(/[?#]/)[0]!);
  if (clean.endsWith("/")) return join(dist, clean, "index.html");
  return join(dist, clean);
};

const sitemap = readdirSync(dist)
  .filter((f) => /^sitemap-\d+\.xml$/.test(f))
  .map((f) => readFileSync(join(dist, f), "utf8"))
  .join("\n");
if (!sitemap) fail("dist", "no sitemap-N.xml");

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

for (const page of pages) {
  const file = fileFor(page);
  if (!existsSync(file)) {
    fail(page, "missing");
    continue;
  }
  const html = readFileSync(file, "utf8");
  const isEs = page.startsWith("/es/");
  const route = isEs ? page.slice(3) : page;

  // Canonical and hreflang.
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canonical !== `${SITE}${page}`) fail(page, `canonical is ${canonical}, expected ${SITE}${page}`);
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  const want: Record<string, string> = { en: `${SITE}${route}`, es: `${SITE}/es${route}`, "x-default": `${SITE}${route}` };
  for (const [lang, href] of Object.entries(want))
    if (!alternates.some(([l, h]) => l === lang && h === href)) fail(page, `no hreflang ${lang} -> ${href}`);
  for (const [l] of alternates) if (!(l! in want)) fail(page, `hreflang ${l} points at a page that does not exist`);
  if (!sitemap.includes(`<loc>${SITE}${page}</loc>`)) fail(page, "not in the sitemap");

  // JSON-LD.
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]!);
  const types: string[] = [];
  for (const b of blocks) {
    try {
      const j = JSON.parse(b);
      if (j["@context"] !== "https://schema.org") fail(page, "JSON-LD without the schema.org context");
      types.push(j["@type"]);
      if (b.includes("aggregateRating")) fail(page, "JSON-LD carries an aggregateRating");
      if (j["@type"] === "BreadcrumbList")
        for (const it of j.itemListElement ?? []) if (!String(it.item).startsWith(SITE)) fail(page, `breadcrumb item ${it.item} is not on the site`);
      if (j["@type"] === "TechArticle" && !/^\d{4}-\d{2}-\d{2}$/.test(j.dateModified ?? "")) fail(page, "TechArticle without an ISO dateModified");
      if (j["@type"] === "FAQPage") {
        const qs = Array.isArray(j.mainEntity) ? j.mainEntity : [];
        if (!qs.length) fail(page, "FAQPage without questions");
        for (const q of qs)
          if (q["@type"] !== "Question" || !q.name || q.acceptedAnswer?.["@type"] !== "Answer" || !q.acceptedAnswer.text)
            fail(page, "FAQPage question without a name or an answer");
      }
      if (j["@type"] === "ItemList" && j.numberOfItems !== en.length) fail(page, `ItemList has ${j.numberOfItems} items, ${en.length} pages exist`);
    } catch (err) {
      fail(page, `JSON-LD does not parse: ${(err as Error).message}`);
    }
  }
  const slug = route.match(/^\/earners\/([^/]+)\/$/)?.[1];
  const seo = slug ? COMPOSE_TARGETS.has(slug) || slug in earnerPay : false;
  const expected =
    route === "/earners/"
      ? ["BreadcrumbList", "ItemList", "SoftwareApplication"]
      : seo
        ? ["BreadcrumbList", "FAQPage", "TechArticle"]
        : ["BreadcrumbList", "TechArticle"];
  if (types.slice().sort().join() !== expected.join()) fail(page, `JSON-LD types ${types.join(", ")}, expected ${expected.join(", ")}`);

  // Internal links and assets.
  for (const m of html.matchAll(/<(a|link|script|img|source)\b[^>]*>/g)) {
    const tag = m[0];
    const ref = attr(tag, "href") ?? attr(tag, "src");
    if (!ref || tag.includes('rel="alternate"') || tag.includes('rel="canonical"')) continue;
    const local = ref.startsWith(SITE) ? ref.slice(SITE.length) || "/" : ref.startsWith("/") && !ref.startsWith("//") ? ref : null;
    if (local && !existsSync(fileFor(local))) fail(page, `link to ${ref} does not resolve in dist/`);
    if (ref.startsWith("#") && ref.length > 1 && !html.includes(`id="${ref.slice(1)}"`)) fail(page, `anchor ${ref} has no target`);
  }
  if (slug && COMPOSE_TARGETS.has(slug)) {
    if (!html.includes(`id="compose-${slug}"`)) fail(page, "compose target without a compose file: check COMPOSE_ALLOWED and the catalog entry");
    if (!/<title>[^<]*Docker Compose/.test(html)) fail(page, "compose target without Docker Compose in its title");
  }
  if (slug && slug in earnerPay && !html.includes('id="h-pay"')) fail(page, "pay target without its pay section");
  for (const code of RETIRED) if (html.includes(code)) fail(page, `still shows the retired referral code ${code}`);
  const raw = html.match(/&lt;\/?(a|b|code)\b/);
  if (raw) fail(page, `shows catalog markup as text: ${raw[0]}`);
}

if (errors.length) {
  console.error(`${errors.length} problem(s) in the earner pages:\n${errors.join("\n")}`);
  process.exit(1);
}
console.log(`earner pages OK: ${en.length} English and ${es.length} Spanish provider pages, plus the two lists; JSON-LD, hreflang, sitemap and links checked`);
