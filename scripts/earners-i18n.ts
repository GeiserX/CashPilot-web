// Keeps the translations of catalog text for the earner pages in step with
// the catalog (see src/lib/earners-i18n.ts).
//
//   bun scripts/earners-i18n.ts es           add an empty entry for every English string
//                                            that has no translation, drop entries no
//                                            page uses any more, and list what is missing
//   bun scripts/earners-i18n.ts es --check   only list; exit 1 when anything is missing
//   bun scripts/earners-i18n.ts es --slugs a,b,c   limit to these earners
//
// Reads the live catalog, or src/data/snapshot.json with CASHPILOT_OFFLINE=1.
// An empty "text" shows English on the page, so a gap is never a broken page.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import snapshot from "../src/data/snapshot.json";
import { fetchCatalog, sourceHash, type Service } from "../src/data/fetch";
import { translatable } from "../src/lib/earner-text";

const args = process.argv.slice(2);
const locale = args.find((a) => !a.startsWith("--") && !args[args.indexOf(a) - 1]?.startsWith("--slugs"));
if (!locale || locale === "en") {
  console.error("usage: bun scripts/earners-i18n.ts <locale> [--check] [--slugs a,b]");
  process.exit(2);
}
const check = args.includes("--check");
const only = args.includes("--slugs") ? new Set(args[args.indexOf("--slugs") + 1]!.split(",")) : null;

const services: Service[] =
  process.env.CASHPILOT_OFFLINE === "1" ? (snapshot as any).services : (await fetchCatalog()).services;
const live = services.filter((s) => (s.status === "active" || s.status === "beta") && (!only || only.has(s.slug)));
const dir = new URL(`../src/data/earners-i18n/${locale}/`, import.meta.url).pathname;
if (!check) mkdirSync(dir, { recursive: true });

let missing = 0;
let dropped = 0;
const report: string[] = [];
for (const s of live) {
  const file = `${dir}${s.slug}.json`;
  const old: Record<string, { en: string; text: string }> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const next: typeof old = {};
  let gaps = 0;
  for (const en of translatable(s)) {
    const h = sourceHash(en);
    next[h] = { en, text: old[h]?.text ?? "" };
    if (!next[h].text.trim()) gaps++;
  }
  dropped += Object.keys(old).filter((h) => !(h in next)).length;
  missing += gaps;
  if (gaps) report.push(`${s.slug}: ${gaps} of ${Object.keys(next).length} untranslated`);
  if (!check) writeFileSync(file, JSON.stringify(next, null, 2) + "\n");
}
console.log(report.join("\n") || `${locale}: every string of ${live.length} earners is translated`);
if (!check && dropped) console.log(`dropped ${dropped} entries no page uses any more`);
if (check && missing) process.exit(1);
