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
 * Earners let through a blocker of detail.composeBlockers, each checked by
 * hand against the provider's own Docker instructions on 2026-12-09. The
 * page says what the compose file leaves out. Any other blocked entry gets
 * no compose file.
 */
export const COMPOSE_ALLOWED: Record<
  string,
  { blockers: string[]; note?: "storjStop" | "xmrigThreads"; firstRun?: "storjSetup"; loopback?: string[] }
> = {
  // The wrapper only lets supervisord wait 270 s for the node to stop; the file
  // keeps stop_grace_period. The notes are the identity and the one-time
  // SETUP run, which the page's setup text covers.
  // The dashboard port goes to 127.0.0.1, as in Storj's own docker run: without
  // CashPilot's fence, its unauthenticated dashboard would face the LAN.
  storj: { blockers: ["entrypoint", "notes"], note: "storjStop", firstRun: "storjSetup", loopback: ["14002:14002"] },
  // The wrapper turns CPU_PERCENT into a thread count on ARM and small-cache
  // CPUs. The command already carries XMRig's own --cpu-max-threads-hint.
  xmrig: { blockers: ["entrypoint"], note: "xmrigThreads" },
};

/** A step after `docker compose up` without which the earner earns nothing, per earner. */
export const AFTER_START: Record<string, "swarmStake"> = {
  "swarm-bee": "swarmStake",
};

/**
 * Splits a catalog command the way CashPilot's worker does (Python's
 * shlex.split in app/orchestrator.py catalog_command_tokens): before any ${VAR}
 * is filled, so a password with a space stays one argument.
 */
export function splitCommand(cmd: string): string[] {
  const out: string[] = [];
  let cur = "";
  let started = false;
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i]!;
    if (quote === "'") {
      if (c === "'") quote = null;
      else cur += c;
    } else if (quote === '"') {
      if (c === '"') quote = null;
      else if (c === "\\" && i + 1 < cmd.length && '"\\$`'.includes(cmd[i + 1]!)) cur += cmd[++i];
      else cur += c;
    } else if (/\s/.test(c)) {
      if (started) out.push(cur);
      cur = "";
      started = false;
    } else {
      started = true;
      if (c === "'" || c === '"') quote = c;
      else if (c === "\\" && i + 1 < cmd.length) cur += cmd[++i];
      else cur += c;
    }
  }
  if (quote) throw new Error(`[earners] unclosed quote in a catalog command: ${cmd}`);
  if (started) out.push(cur);
  return out;
}

const varsIn = (text: string) => new Set([...text.matchAll(/\$\{(\w+)\}/g)].map((m) => m[1]!));

export interface HandCompose {
  compose: string;
  env: string;
  /** Per-architecture images the catalog names (arm64, arm), for the page to show. */
  imageByArch: Record<string, string>;
  /** Set when the file leaves out a CashPilot wrapper (COMPOSE_ALLOWED). */
  wrapperLeftOut: "storjStop" | "xmrigThreads" | null;
  /** A one-time step before the first `docker compose up`. */
  firstRun: "storjSetup" | null;
  /** A step after the first start (AFTER_START). */
  afterStart: "swarmStake" | null;
  /** The image is built for amd64 alone, so the file pins platform: linux/amd64. */
  amd64Only: boolean;
}

/**
 * A compose file and its .env for running the earner without CashPilot, built
 * from the catalog's docker block. It runs what CashPilot's own export
 * (app/compose_generator.py) runs, minus the dashboard labels: the pinned
 * image, the command split into one item per argument, init, the memory cap
 * and the stop grace. A required setting left empty in .env stops
 * `docker compose up` with its name. Only for entries whose block needs
 * nothing CashPilot's worker fills in (detail.handCompose), or whose blockers were checked by hand
 * (COMPOSE_ALLOWED).
 */
export function handCompose(s: Service): HandCompose | null {
  const d = s.detail;
  const allowed = COMPOSE_ALLOWED[s.slug];
  // Snapshots older than composeBlockers lack it: then only detail.handCompose counts.
  const through = Boolean(allowed && d.composeBlockers?.length && d.composeBlockers.every((b) => allowed.blockers.includes(b)));
  if (!d.image || !(d.handCompose || through)) return null;
  const wrapper = through && d.composeBlockers.includes("entrypoint") ? (allowed!.note ?? null) : null;
  const q = (v: string) => (/^[\w./:@-]+$/.test(v) && !/^[-:]/.test(v) ? v : JSON.stringify(v));
  const required = new Set(d.env.filter((e) => e.required).map((e) => e.key));
  const inCommand = d.command ? varsIn(d.command) : new Set<string>();
  const inVolumes = new Set(d.volumes.flatMap((v) => [...varsIn(v)]));
  // A required value, or a host path, that is empty makes Compose stop and name it, even one with a default: .env still carries the default.
  const guard = (text: string, keys: Set<string>) =>
    text.replace(/\$\{(\w+)\}/g, (all, k: string) => (keys.has(k) ? `\${${k}:?set ${k} in .env}` : all));

  const lines = [`services:`, `  ${s.slug}:`, `    image: ${d.image}`];
  // An image built for amd64 alone: say so, or Docker on ARM fails with "exec format error".
  const amd64Only = d.imagePlatforms.length === 1 && d.imagePlatforms[0] === "linux/amd64" && !Object.keys(d.imageByArch ?? {}).length;
  if (amd64Only) lines.push(`    platform: linux/amd64`);
  lines.push(`    restart: unless-stopped`);
  // Settings the image reads from its environment. One the command or a volume
  // already carries is not repeated, so a password sits in one place.
  const environment = d.env.filter((e) => !inCommand.has(e.key) && !inVolumes.has(e.key));
  if (environment.length) {
    lines.push(`    environment:`);
    for (const e of environment) lines.push(`      ${e.key}: ${JSON.stringify(guard(`\${${e.key}}`, required))}`);
  }
  if (d.command) lines.push(`    command:`, ...splitCommand(d.command).map((a) => `      - ${JSON.stringify(guard(a, required))}`));
  if (d.networkMode) lines.push(`    network_mode: ${q(d.networkMode)}`);
  const loopback = new Set(through ? (allowed!.loopback ?? []) : []);
  if (d.ports.length) lines.push(`    ports:`, ...d.ports.map((p) => `      - ${JSON.stringify(loopback.has(p) ? `127.0.0.1:${p}` : p)}`));
  if (d.volumes.length) lines.push(`    volumes:`, ...d.volumes.map((v) => `      - ${JSON.stringify(guard(v, inVolumes))}`));
  if (d.capAdd.length) lines.push(`    cap_add:`, ...d.capAdd.map((c) => `      - ${q(c)}`));
  if (d.devices.length) lines.push(`    devices:`, ...d.devices.map((v) => `      - ${JSON.stringify(v)}`));
  // Snapshots older than these fields lack them: fall back to the worker's defaults.
  lines.push(`    init: ${d.init !== false}`);
  if (d.memLimit) lines.push(`    mem_limit: ${q(d.memLimit)}`);
  if (d.stopTimeout && d.stopTimeout > 0) lines.push(`    stop_grace_period: ${d.stopTimeout}s`);
  const named = d.volumes.map((v) => v.split(":")[0]!).filter((h) => h && !h.startsWith("/") && !h.startsWith(".") && !h.startsWith("$") && !h.startsWith("~"));
  if (named.length) lines.push(`volumes:`, ...[...new Set(named)].map((n) => `  ${n}:`));
  const env = d.env.map((e) => `${e.key}=${envDefault(e.default)}`).join("\n");
  return { compose: lines.join("\n"), env, imageByArch: d.imageByArch ?? {}, wrapperLeftOut: wrapper, firstRun: (through && allowed!.firstRun) || null, afterStart: AFTER_START[s.slug] ?? null, amd64Only };
}
