// Fails when the site shows a plain link beside an affiliate link.
//
// The rule: where the project has an affiliate or referral link for a
// provider, shop or host, the page shows only that link, labelled "Paid
// link". It never shows a "direct link", a "plain link" or any other link
// without the code to the same site beside it.
//
// Checks, in this order:
// 1. Sources: no `paid.direct` key or call, and no banned phrase in any
//    src/i18n/<locale>.json string.
// 2. The build in dist/ (run `bun run build` first): in every block (p, li,
//    td, dd, ...) and every table row that holds a rel="sponsored" link, no
//    other link goes to the same site, and no page that holds a
//    rel="sponsored" link shows a banned phrase.
//
// Usage: bun scripts/links-check.ts [dist-dir]
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dist = process.argv[2] ?? join(root, "dist");
const errors: string[] = [];

// Words that announce a link without the code, in English, Spanish and the
// words each locale used for the old "direct link" label.
const BANNED = [
  "direct link",
  "plain link",
  "non-affiliate",
  "without referral",
  "without the code",
  "no code",
  "nothing extra",
  "sin referido",
  "nada extra",
  "enlace directo",
  "direkter link",
  "lien direct",
  "link diretto",
  "link direto",
  "directe link",
  "link bezpośredni",
  "прямая ссылка",
  "пряме посилання",
  "doğrudan bağlantı",
  "رابط مباشر",
  "सीधा लिंक",
  "tautan langsung",
  "direktang link",
  "直接リンク",
  "직접 링크",
  "直接链接",
  "ลิงก์ตรง",
  "liên kết trực tiếp",
];
const bannedIn = (text: string) => {
  const low = text.toLowerCase();
  return BANNED.filter((p) => low.includes(p));
};

// 1. Sources.
const i18nDir = join(root, "src/i18n");
const walkStrings = (o: unknown, path: string, out: [string, string][] = []) => {
  if (typeof o === "string") out.push([path, o]);
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walkStrings(v, path ? `${path}.${k}` : k, out);
  return out;
};
for (const f of readdirSync(i18nDir).filter((f) => f.endsWith(".json"))) {
  for (const [key, value] of walkStrings(JSON.parse(readFileSync(join(i18nDir, f), "utf8")), "")) {
    if (key === "paid.direct") errors.push(`src/i18n/${f}: the key paid.direct is back; a paid link never gets a direct link beside it`);
    for (const p of bannedIn(value)) errors.push(`src/i18n/${f}: ${key} says "${p}"`);
  }
}
const walkFiles = (dir: string, ext: RegExp, out: string[] = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkFiles(p, ext, out);
    else if (ext.test(name)) out.push(p);
  }
  return out;
};
for (const f of walkFiles(join(root, "src"), /\.(astro|ts|tsx|js|mjs)$/)) {
  if (/["'`]paid\.direct["'`]/.test(readFileSync(f, "utf8")))
    errors.push(`${relative(root, f)}: uses paid.direct; a paid link never gets a direct link beside it`);
}

// 2. The build.
// The site a link opens, without "www." and other subdomains, so that
// shop.ledger.com and ledger.com count as the same site.
const site = (href: string): string | null => {
  let host: string;
  try {
    host = new URL(href).hostname.toLowerCase();
  } catch {
    return null;
  }
  const labels = host.split(".");
  const n = labels.length >= 3 && labels.at(-1)!.length === 2 && /^(co|com|net|org|gov|edu|ac)$/.test(labels.at(-2)!) ? 3 : 2;
  return labels.slice(-n).join(".");
};

// Elements that group links a reader sees together. A row of a table counts
// as one group as well as each of its cells. Any other element (a div, a span)
// groups the links that are its direct children.
const BLOCKS = new Set(["p", "li", "td", "th", "dd", "dt", "tr", "figcaption", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6"]);
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
interface Link {
  href: string;
  sponsored: boolean;
  text: string;
}
interface Block {
  tag: string;
  /** A BLOCKS element: it groups every link inside it, not only its direct children. */
  group: boolean;
  links: Link[];
}

const attr = (attrs: string, name: string) =>
  attrs.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(1).find((v) => v !== undefined) ?? null;
const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;|&#160;/g, " ");

const checkPage = (file: string, raw: string) => {
  const html = raw.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, "");
  const closed: Block[] = [];
  const stack: Block[] = [];
  let link: Link | null = null;
  let pageText = "";
  let sponsoredOnPage = false;
  const tokens = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  for (const m of html.matchAll(tokens)) {
    const [, slash, rawTag, attrs, text] = m;
    if (text !== undefined) {
      const t = decode(text);
      pageText += t;
      if (link) link.text += t;
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (tag === "a") {
      if (slash) {
        link = null;
        continue;
      }
      const href = attr(attrs, "href");
      const rel = (attr(attrs, "rel") ?? "").toLowerCase().split(/\s+/);
      if (!href) continue;
      link = { href: decode(href), sponsored: rel.includes("sponsored"), text: "" };
      if (link.sponsored) sponsoredOnPage = true;
      const holders = new Set(stack.filter((b) => b.group));
      if (stack.length) holders.add(stack[stack.length - 1]);
      for (const b of holders) b.links.push(link);
      continue;
    }
    if (VOID.has(tag) || attrs.trimEnd().endsWith("/")) continue;
    if (!slash) stack.push({ tag, group: BLOCKS.has(tag), links: [] });
    else {
      const i = stack.map((b) => b.tag).lastIndexOf(tag);
      if (i >= 0) closed.push(...stack.splice(i).reverse());
    }
  }
  closed.push(...stack);

  const name = relative(dist, file);
  for (const b of closed) {
    const paid = b.links.filter((l) => l.sponsored);
    if (paid.length === 0) continue;
    const paidSites = new Set(paid.map((l) => site(l.href)).filter(Boolean));
    for (const l of b.links) {
      if (l.sponsored) continue;
      const s = site(l.href);
      if (s && paidSites.has(s))
        errors.push(`${name}: <${b.tag}> holds a paid link to ${s} and a link without the code beside it: "${l.text.trim()}" ${l.href}`);
    }
  }
  if (sponsoredOnPage) for (const p of bannedIn(pageText)) errors.push(`${name}: a page with paid links says "${p}"`);
};

if (!existsSync(dist)) {
  errors.push(`${relative(root, dist) || dist} does not exist; run \`bun run build\` first`);
} else {
  const pages = walkFiles(dist, /\.html$/);
  for (const f of pages) checkPage(f, readFileSync(f, "utf8"));
  console.log(`Checked ${pages.length} pages in ${relative(root, dist) || dist}.`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} problem(s): a paid link must stand alone, with no link without the code beside it.`);
  process.exit(1);
}
console.log("No plain link beside a paid link.");
