// The earner pages: /earners/ and one page per live earner at /earners/<slug>/.
// Everything here is computed from the catalog the build fetched (src/data),
// so a new earner in GeiserX/CashPilot gets its page, its JSON-LD and its row
// on /earners/ at the next build, with no edit here.
import type { RatingRules, Service, SiteData } from "../data/fetch";
import { isLive, isReferral } from "../data";
import { getLocale, type Locale } from "../i18n";
export { oneLine } from "./earner-text";

/** The locales the earner pages are built in. Twenty locales times 63 pages would be over a thousand thin pages. */
export const EARNER_LOCALES: Locale[] = [getLocale("en"), getLocale("es")];

/** getStaticPaths entries for the earner locales. English has no prefix. */
export const earnerLocaleParams = () => EARNER_LOCALES.map((l) => ({ params: { locale: l.path || undefined } }));

/**
 * A referral code the project replaced, mapped to the one to use. The catalog
 * is the source of every code (fix codes there); this only stops a page from
 * showing a code the project retired while the catalog change waits for its
 * release. An entry does nothing once the catalog carries the new code.
 */
const REPLACED_CODES: Record<string, { from: string; to: string }> = {
  unmineable: { from: "awk6-j1z0", to: "cashpilot-club" },
};

/** The sign-up link and code a page shows for a service, with any replaced code swapped. */
export function referralFor(s: Service): { url: string | null; code: string | null; isReferral: boolean } {
  const r = REPLACED_CODES[s.slug];
  const swap = (v: string | null) => (v && r ? v.split(r.from).join(r.to) : v);
  const fixed: Service = { ...s, signupUrl: swap(s.signupUrl), code: swap(s.code), codeEntry: swap(s.codeEntry) };
  return { url: fixed.signupUrl, code: fixed.code, isReferral: isReferral(fixed) };
}

/** The live earners, in the catalog's own order: priority first, then category, then name. */
export function liveEarners(data: SiteData): Service[] {
  const pri = (s: Service) => s.priority ?? Number.POSITIVE_INFINITY;
  return data.services.filter(isLive).sort((a, b) => pri(a) - pri(b) || a.name.localeCompare(b.name, "en"));
}

/** Starts with one click in Docker: a live entry with an image. Same rule as the README count in CashPilot. */
export const oneClick = (s: Service) => Boolean(s.detail.image);

/** CashPilot reads this earner's balance. */
export const tracked = (data: SiteData, s: Service) => data.collectors.includes(s.slug);

/** The headline numbers, all from the catalog of this build. */
export function earnerCounts(data: SiteData) {
  const live = liveEarners(data);
  return {
    live: live.length,
    oneClick: live.filter(oneClick).length,
    tracked: live.filter((s) => tracked(data, s)).length,
  };
}

/**
 * The name for titles. A trailing parenthetical of three words or more is a
 * description, not part of the name: "unMineable (CPU mining, paid in your
 * coin)" -> "unMineable". "Kryptex Pool (Ergo)" and "Sia (hostd)" stay whole.
 */
export function shortName(s: Service): string {
  const m = s.name.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  return m && m[1] && m[2]!.trim().split(/\s+/).length >= 3 ? m[1].trim() : s.name;
}

const GRADE_ORDER = ["A", "B", "C", "D", "F"];
const worse = (a: string, b: string) => (GRADE_ORDER.indexOf(a) >= GRADE_ORDER.indexOf(b) ? a : b);

/**
 * The grade letter, computed the way CashPilot's app/ratings.py does from the
 * published method (services/_ratings.yml): points per verdict, a band on the
 * percentage of the maximum, then every ceiling that holds. Null when the
 * service has no rating block or misses a criterion: never a guessed letter.
 */
export function grade(rules: RatingRules, s: Service): string | null {
  const r = s.detail.rating;
  if (!r) return null;
  const keys = rules.criteria.map((c) => c.key);
  if (!keys.length || keys.some((k) => !(k in r.verdicts))) return null;
  const score = keys.reduce((sum, k) => sum + (rules.points[r.verdicts[k]!] ?? 0), 0);
  const max = keys.length * Math.max(...Object.values(rules.points));
  const percent = (score / max) * 100;
  let letter = rules.bands.find((b) => percent >= b.min_percent)?.grade ?? "F";
  const unknowns = keys.filter((k) => r.verdicts[k] === "unknown").length;
  for (const cap of rules.caps) {
    const holds =
      cap.key === "container_prohibited"
        ? s.detail.containerProhibited
        : cap.key === "poor_payout_or_safety"
          ? r.verdicts.payout_record === "poor" || r.verdicts.account_safety === "poor"
          : cap.key === "thin_evidence"
            ? unknowns >= (cap.min_unknown ?? Number.POSITIVE_INFINITY)
            : (() => {
                throw new Error(`[earners] unknown cap "${cap.key}" in services/_ratings.yml: teach src/lib/earners.ts grade() about it`);
              })();
    if (holds) letter = worse(letter, cap.max_grade);
  }
  return letter;
}

/**
 * Errors for every live earner that lacks a fact its page needs. index.ts
 * throws on them, so a catalog entry that cannot make a full page fails the
 * build by name instead of publishing a broken page.
 */
export function checkEarners(data: SiteData): string[] {
  const errors: string[] = [];
  const slugs = new Set<string>();
  for (const s of data.services.filter(isLive)) {
    const miss = (what: string) => errors.push(`${s.slug}: ${what}`);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(s.slug)) miss("slug is not URL-safe");
    if (slugs.has(s.slug)) miss("slug appears twice");
    slugs.add(s.slug);
    if (!s.name.trim()) miss("no name");
    if (!s.detail.description && !s.shortDescription) miss("no description or short_description");
    if (!/^https:\/\//.test(s.website)) miss("website is not an https:// URL");
    if (!s.detail.rating?.reviewedOn) miss("no rating.reviewed_on (the page's dateModified)");
    else if (!grade(data.ratingRules, s)) miss("rating.verdicts misses a criterion of services/_ratings.yml");
  }
  return errors;
}


/** True when the referee gets something; the catalog writes "Nothing extra" when they do not. */
export const hasBonus = (s: Service) => Boolean(s.bonusReferee?.trim()) && !/^nothing extra\b/i.test(s.bonusReferee!.trim());

/**
 * Catalog text split into its inline markup, so a page can render it: the
 * catalog writes <a href="https://...">, <code> and <b> in setup notes and
 * setting help. Any other markup stays text, escaped by Astro.
 */
export type RichPart = { text: string; href?: string; tag?: "code" | "b" };
export function richParts(text: string): RichPart[] {
  const out: RichPart[] = [];
  const re = /<a href=(["'])(https:\/\/[^"'<>]+)\1[^>]*>([^<]*)<\/a>|<(code|b)>([^<]*)<\/\4>/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) });
    out.push(m[2] ? { text: m[3]!, href: m[2] } : { text: m[5]!, tag: m[4] as "code" | "b" });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** The value a compose .env line gets: the catalog default, with CashPilot's {hostname} placeholder made concrete. */
const envDefault = (v: string | null) => (v ?? "").replace(/\{hostname\}/g, "my-device");

/**
 * A compose file and its .env for running the earner without CashPilot, built
 * from the catalog's docker block. Only for entries whose block needs nothing
 * CashPilot's worker fills in (detail.handCompose).
 */
export function handCompose(s: Service): { compose: string; env: string } | null {
  const d = s.detail;
  if (!d.handCompose || !d.image) return null;
  const q = (v: string) => (/^[\w./:@-]+$/.test(v) ? v : JSON.stringify(v));
  const lines = [`services:`, `  ${s.slug}:`, `    image: ${d.image}`, `    restart: unless-stopped`];
  if (d.env.length) {
    lines.push(`    environment:`);
    for (const e of d.env) lines.push(`      ${e.key}: \${${e.key}}`);
  }
  // An argument list, so a value with spaces or | (a Traffmonetizer token) stays one argument after interpolation.
  if (d.command) lines.push(`    command: [${d.command.trim().split(/\s+/).map((a) => JSON.stringify(a)).join(", ")}]`);
  if (d.networkMode) lines.push(`    network_mode: ${q(d.networkMode)}`);
  if (d.ports.length) lines.push(`    ports:`, ...d.ports.map((p) => `      - ${JSON.stringify(p)}`));
  if (d.volumes.length) lines.push(`    volumes:`, ...d.volumes.map((v) => `      - ${JSON.stringify(v)}`));
  if (d.capAdd.length) lines.push(`    cap_add:`, ...d.capAdd.map((c) => `      - ${q(c)}`));
  if (d.devices.length) lines.push(`    devices:`, ...d.devices.map((v) => `      - ${JSON.stringify(v)}`));
  const named = d.volumes.map((v) => v.split(":")[0]!).filter((h) => h && !h.startsWith("/") && !h.startsWith(".") && !h.startsWith("$") && !h.startsWith("~"));
  if (named.length) lines.push(`volumes:`, ...[...new Set(named)].map((n) => `  ${n}:`));
  const env = d.env.map((e) => `${e.key}=${envDefault(e.default)}`).join("\n");
  return { compose: lines.join("\n"), env };
}
