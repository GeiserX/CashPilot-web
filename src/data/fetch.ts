// Fetches everything the site shows from GitHub and Docker Hub. Used at build
// time (src/data/index.ts) and by `bun run data:snapshot`, which writes the
// committed fallback in src/data/snapshot.json.
import { createHash } from "node:crypto";
import { parse as parseYaml } from "yaml";
import pins from "./pins.json";
import { LOCALES, DEFAULT_LOCALE } from "../i18n/locales";
import { toEarnerDetail, type EarnerDetail } from "../lib/earner-detail";
import { COMPOSE_SUM_LINE, composeSumsUrl, desktopRelease, files, releaseFile } from "../lib/links";
import { PAYOUTS_DOC, projectPayoutSlugs } from "../lib/project-payouts";

export const OWNER = "GeiserX";
export const REPOS = {
  web: "CashPilot",
  desktop: "CashPilot-Desktop",
  android: "CashPilot-android",
  mcp: "cashpilot-mcp",
  ha: "cashpilot-ha",
} as const;
export type RepoKey = keyof typeof REPOS;

export interface Service {
  slug: string;
  name: string;
  category: string;
  status: string;
  priority: number | null;
  website: string;
  shortDescription: string;
  signupUrl: string | null;
  code: string | null;
  codeEntry: string | null;
  bonusReferee: string | null;
  bonusReferrer: string | null;
  residentialIp: boolean | null;
  /** Whether a VPS or datacenter IP earns. The catalog's vps_ip, else the opposite of residential_ip. */
  vpsIp?: boolean | null;
  /** The service needs a GPU. */
  gpu?: boolean;
  devicesPerIp: number | null;
  /** The catalog's note on the requirements, such as a lower datacenter rate. */
  note?: string | null;
  /** The currency the service pays in (payment.currency), such as DPR. */
  payCurrency?: string | null;
  /** Non-monetary payout verification verdict from rating.verdicts.payout_record. */
  payoutRecord?: "good" | "fair" | "poor" | "unknown" | null;
  /** ISO date when the catalog rating was last reviewed (rating.reviewed_on). */
  ratingReviewedOn?: string | null;
  paymentMethods: string[];
  minimumPayout: string | null;
  docker: boolean;
  platforms: string[];
  /** Everything a provider page at /earners/<slug>/ shows (src/lib/earner-detail.ts). */
  detail: EarnerDetail;
}

/** The published grading method, services/_ratings.yml in GeiserX/CashPilot. */
export interface RatingRules {
  criteria: { key: string; title: string }[];
  points: Record<string, number>;
  bands: { grade: string; min_percent: number }[];
  caps: { key: string; max_grade: string; min_unknown?: number }[];
}

/**
 * Where CashPilot Desktop's Secure VM may run a service, read from the Desktop
 * repo (catalog-overlay/append). The site only shows it; it never decides it.
 */
export interface SecureVm {
  linux: boolean;
  macos: boolean;
  windows: boolean;
  /** "terms" or "unsigned": never in any Secure VM. */
  refused: string | null;
}

export interface Asset {
  name: string;
  size: number;
}

export interface Release {
  tag: string;
  publishedAt: string;
  assets: Asset[];
}

/**
 * Translated catalog strings, by locale code, then by catalog key
 * (`<slug>.<YAML path>`, e.g. `iproyal.payment.minimum_payout`). Holds only
 * translations whose source hash matches today's English, so a stale or
 * missing one shows English.
 */
export type CatalogI18n = Record<string, Record<string, string>>;

/** The catalog fields the site shows, as YAML paths inside a service file. */
export const CATALOG_I18N_FIELDS = ["referral.bonus.referee", "payment.minimum_payout", "requirements.note"] as const;
export type CatalogField = (typeof CATALOG_I18N_FIELDS)[number];

export interface SiteData {
  fetchedAt: string;
  services: Service[];
  catalogI18n: CatalogI18n;
  stars: Record<RepoKey, number>;
  pulls: { ui: number; worker: number };
  releases: Record<"web" | "desktop" | "android" | "mcp", Release>;
  desktopSha256: Record<string, string>;
  images: { ui: string; worker: string };
  /** Whether the docs page "For AI agents" is published yet. */
  agentsDoc: boolean;
  /** The grading method the provider pages compute each letter from. */
  ratingRules: RatingRules;
  /** Slugs with a live balance collector: the keys of COLLECTOR_MAP in CashPilot's app/collectors/__init__.py. */
  collectors: string[];
  /** Secure VM placement per slug, from CashPilot Desktop. A slug not listed is never offered there. */
  secureVm: Record<string, SecureVm>;
  /** Slugs of the providers that paid the project: the confirmed receipts in CashPilot's docs/research/our-payouts.md. */
  projectPayouts: string[];
}

const TIMEOUT_MS = 20_000;
export const AGENTS_DOC_URL = "https://geiserx.github.io/CashPilot/for-ai-agents/";

function ghHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "cashpilot-web-build",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function get(url: string, headers: Record<string, string> = {}, tries = 3, method = "GET"): Promise<Response> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { method, headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.ok) return res;
      if (res.status < 500 || i >= tries) throw new Error(`${res.status} ${res.statusText} for ${url}`);
    } catch (e) {
      if (i >= tries || String(e).includes(" for http")) throw e;
    }
    await new Promise((r) => setTimeout(r, 500 * i));
  }
}

/** Runs fn over items with at most `limit` calls in flight. */
async function pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]!);
      }
    }),
  );
  return out;
}

const gh = async (path: string) => (await get(`https://api.github.com/${path}`, ghHeaders())).json() as Promise<any>;
const raw = async (repo: string, ref: string, path: string) =>
  (await get(`https://raw.githubusercontent.com/${OWNER}/${repo}/${ref}/${path}`)).text();

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function toService(d: any): Service {
  const r = d.referral ?? {};
  const req = d.requirements ?? {};
  const pay = d.payment ?? {};
  const rating = d.rating ?? {};
  const rawRecord = rating.verdicts?.payout_record;
  const payoutRecord =
    rawRecord === "good" || rawRecord === "fair" || rawRecord === "poor" || rawRecord === "unknown"
      ? rawRecord
      : null;
  return {
    slug: String(d.slug),
    name: String(d.name),
    category: String(d.category),
    status: String(d.status),
    priority: num(d.priority),
    website: String(d.website ?? ""),
    shortDescription: str(d.short_description) ?? "",
    signupUrl: str(r.signup_url),
    code: r.code == null ? null : String(r.code),
    codeEntry: r.code_entry == null ? null : String(r.code_entry),
    bonusReferee: str(r.bonus?.referee),
    bonusReferrer: str(r.bonus?.referrer),
    residentialIp: typeof req.residential_ip === "boolean" ? req.residential_ip : null,
    vpsIp:
      typeof req.vps_ip === "boolean"
        ? req.vps_ip
        : typeof req.residential_ip === "boolean"
          ? !req.residential_ip
          : null,
    gpu: req.gpu === true,
    devicesPerIp: num(req.devices_per_ip),
    note: str(req.note),
    payCurrency: str(pay.currency),
    payoutRecord,
    ratingReviewedOn: str(rating.reviewed_on),
    paymentMethods: Array.isArray(pay.methods) ? pay.methods.map(String) : [],
    minimumPayout: str(pay.minimum_payout),
    docker: Boolean(d.docker?.image),
    platforms: Array.isArray(d.platforms) ? d.platforms.map(String) : [],
    detail: toEarnerDetail(d),
  };
}

/** First 12 hex characters of SHA-256 over the UTF-8 English string: the catalog's `source` hash. */
export const sourceHash = (english: string) => createHash("sha256").update(english, "utf8").digest("hex").slice(0, 12);

function atPath(doc: any, path: string): unknown {
  return path.split(".").reduce((cur, k) => (cur && typeof cur === "object" ? cur[k] : undefined), doc);
}

/**
 * Keeps the entries of one `services/_i18n/<locale>.yml` that are fresh: a
 * non-empty `text` whose `source` hash matches the English string in today's
 * service file. Everything else falls back to English.
 */
export function freshTranslations(file: unknown, english: Map<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  if (!file || typeof file !== "object") return out;
  for (const [key, entry] of Object.entries(file as Record<string, any>)) {
    const en = english.get(key);
    const text = typeof entry?.text === "string" ? entry.text.trim() : "";
    if (en !== undefined && text && entry.source === sourceHash(en)) out[key] = text;
  }
  return out;
}

/**
 * The catalog and its translations. Translations live beside the service files
 * in `services/_i18n/<locale>.yml`; a locale without a file has none yet, which
 * is an answer, not a failure.
 */
export async function fetchCatalog(): Promise<{ services: Service[]; catalogI18n: CatalogI18n }> {
  const tree = await gh(`repos/${OWNER}/${REPOS.web}/git/trees/main?recursive=1`);
  const all: string[] = tree.tree.map((t: any) => t.path as string);
  const paths = all.filter((p) => /^services\/[^_/][^/]*\/[^/]+\.ya?ml$/.test(p));
  if (paths.length < 10) throw new Error(`catalog looks empty (${paths.length} files)`);
  const docs = await pool(paths, 6, async (p) => parseYaml(await raw(REPOS.web, "main", p)));
  const services = docs.map(toService).sort((a, b) => a.name.localeCompare(b.name, "en"));

  // The English strings, exactly as the YAML parser returns them.
  const english = new Map<string, string>();
  for (const d of docs)
    for (const field of CATALOG_I18N_FIELDS) {
      const v = atPath(d, field);
      if (typeof v === "string") english.set(`${d.slug}.${field}`, v);
    }
  const catalogI18n: CatalogI18n = {};
  const targets = LOCALES.filter((l) => l.code !== DEFAULT_LOCALE && all.includes(`services/_i18n/${l.code}.yml`));
  await pool(targets, 6, async (l) => {
    const fresh = freshTranslations(parseYaml(await raw(REPOS.web, "main", `services/_i18n/${l.code}.yml`)), english);
    if (Object.keys(fresh).length) catalogI18n[l.code] = fresh;
  });
  return { services, catalogI18n };
}

/** The grading method. A file without criteria, bands or points fails, so no page shows a letter from half a method. */
export async function fetchRatingRules(): Promise<RatingRules> {
  const d: any = parseYaml(await raw(REPOS.web, "main", "services/_ratings.yml"));
  const criteria = Array.isArray(d?.criteria) ? d.criteria.map((c: any) => ({ key: String(c.key), title: String(c.title) })) : [];
  if (!criteria.length || !Array.isArray(d.bands) || !d.points) throw new Error("services/_ratings.yml has no criteria, bands or points");
  return { criteria, points: d.points, bands: d.bands, caps: Array.isArray(d.caps) ? d.caps : [] };
}

/**
 * The slugs CashPilot reads a balance for: the keys of COLLECTOR_MAP. The
 * catalog's collector.type says how a collector would read, not that one is
 * wired, so the map in the code is the only true count.
 */
export async function fetchCollectors(): Promise<string[]> {
  const src = await raw(REPOS.web, "main", "app/collectors/__init__.py");
  const body = src.match(/^COLLECTOR_MAP[^=\n]*=\s*\{([\s\S]*?)^\}/m)?.[1];
  const slugs = body ? [...body.matchAll(/^\s*"([a-z0-9-]+)"\s*:/gm)].map((m) => m[1]!) : [];
  if (slugs.length < 5) throw new Error(`COLLECTOR_MAP not found or nearly empty in app/collectors/__init__.py (${slugs.length} keys)`);
  return slugs;
}

/** The last Desktop version with a Secure VM. The earner pages name it (page.fact.secureVm). */
export const SECURE_VM_TAG = "v2.3.0";

/** The Secure VM fields of Desktop's catalog overlay at one ref. That version runs no Secure VM on Linux. */
async function secureVmAt(ref: string): Promise<Record<string, SecureVm>> {
  const repo = REPOS.desktop;
  const tree = await gh(`repos/${OWNER}/${repo}/git/trees/${ref}?recursive=1`);
  const paths: string[] = tree.tree
    .map((t: any) => t.path as string)
    .filter((p: string) => /^catalog-overlay\/append\/[^_/][^/]*\/[^/]+\.ya?ml$/.test(p));
  const out: Record<string, SecureVm> = {};
  await pool(paths, 6, async (p) => {
    const guest = (parseYaml(await raw(repo, ref, p)) as any)?.guest;
    if (!guest || typeof guest !== "object") return;
    out[p.split("/").pop()!.replace(/\.ya?ml$/, "")] = {
      linux: false,
      macos: Boolean(guest.macos),
      windows: Boolean(guest.windows),
      refused: typeof guest.refused === "string" ? guest.refused : null,
    };
  });
  if (!Object.keys(out).length) throw new Error(`no Secure VM entries in ${repo} at ${ref}`);
  return out;
}

/**
 * Where the Secure VM of SECURE_VM_TAG may run a service. A refusal added to
 * the catalog after that release wins: the provider's terms bind there too.
 */
export async function fetchSecureVm(): Promise<Record<string, SecureVm>> {
  const [released, current] = await Promise.all([secureVmAt(SECURE_VM_TAG), secureVmAt("main")]);
  for (const [slug, v] of Object.entries(current)) if (v.refused) released[slug] = v;
  return released;
}

/**
 * A release by tag, or the latest one. Desktop is read at the tag pinned in
 * pins.json, so its download links change only through a PR
 * (scripts/bump-pins.ts checks every linked file first). The web and Android
 * releases follow new releases, see fetchWebRelease and fetchAndroidRelease.
 */
async function fetchRelease(repoSlug: string, tag?: string): Promise<Release> {
  return toRelease(await gh(`repos/${repoSlug}/releases/${tag ? `tags/${tag}` : "latest"}`));
}

const toRelease = (r: any): Release => ({
  tag: r.tag_name,
  publishedAt: r.published_at,
  assets: (r.assets ?? []).map((a: any) => ({ name: a.name, size: a.size })),
});

/** Whether a release holds the APK the download button links, fully uploaded. */
const hasApk = (r: any) => Array.isArray(r?.assets) && r.assets.some((a: any) => a?.name === files.apk && a.state === "uploaded" && a.size > 0);

/**
 * The Android release the site offers: the newest published stable release that
 * holds the APK, if the APK's public URL answers. Each Pages build reads it
 * again, so the page follows new releases by itself. When GitHub gives no usable answer, it is the tag pinned
 * in pins.json, whose APK scripts/bump-pins.ts checked. This never fails: the
 * link needs only the tag, and without the asset list the page leaves out the
 * file size.
 */
export async function fetchAndroidRelease(log: (m: string) => void = console.warn): Promise<Release> {
  const slug = `${OWNER}/${REPOS.android}`;
  try {
    const list = await gh(`repos/${slug}/releases?per_page=100`);
    if (!Array.isArray(list)) throw new Error("the release list is not a list");
    const newest = list
      .filter((r) => r?.draft === false && r.prerelease === false && /^v\d+\.\d+\.\d+$/.test(r.tag_name) && Date.parse(r.published_at) > 0 && hasApk(r))
      .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0];
    if (!newest) throw new Error(`no stable release holds ${files.apk}`);
    // The page links this exact URL, so it has to answer before it is published.
    await get(releaseFile(slug, newest.tag_name, files.apk), {}, 3, "HEAD");
    return toRelease(newest);
  } catch (e) {
    log(`[data] release android: ${(e as Error).message}; using the pinned ${pins.android}`);
  }
  try {
    const pinned = await gh(`repos/${slug}/releases/tags/${pins.android}`);
    if (pinned?.tag_name === pins.android && hasApk(pinned)) return toRelease(pinned);
  } catch {
    // Only the file size is lost.
  }
  return { tag: pins.android, publishedAt: "", assets: [] };
}

async function fetchPulls(image: string): Promise<number> {
  const r: any = await (await get(`https://hub.docker.com/v2/repositories/${image}/`)).json();
  if (typeof r.pull_count !== "number") throw new Error(`no pull_count for ${image}`);
  return r.pull_count;
}

export function parseSha256Sums(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const m = line.trim().match(/^([0-9a-f]{64})\s+\*?(.+)$/i);
    if (m) out[m[2]!.trim()] = m[1]!.toLowerCase();
  }
  return out;
}

/** The file name of the compose file each CashPilot release publishes as an asset. */
export const COMPOSE_ASSET = "docker-compose.yml";

/**
 * Why the Docker card's install command would refuse this compose file, or an
 * empty list when it starts. The command keeps every SHA256SUMS line that
 * matches COMPOSE_SUM_LINE and checks the file against each one, so each such
 * line must exist and hold the file's own hash.
 */
export function composeSumProblems(tag: string, compose: string, sums: string): string[] {
  const want = new RegExp(COMPOSE_SUM_LINE);
  const lines = sums.split("\n").filter((l) => want.test(l));
  if (!lines.length) return [`SHA256SUMS of ${tag} has no docker-compose.yml line in the form the install command checks`];
  const hash = createHash("sha256").update(compose).digest("hex");
  return lines.some((l) => l.slice(0, 64) !== hash) ? [`docker-compose.yml of ${tag} does not match its SHA256SUMS line (file hash ${hash})`] : [];
}

/** The compose asset of a web release, read only when SHA256SUMS approves its bytes. */
async function verifiedCompose(tag: string): Promise<string> {
  const [compose, sums] = await Promise.all([get(composeAssetUrl(tag)).then((r) => r.text()), get(composeSumsUrl(tag)).then((r) => r.text())]);
  const problems = composeSumProblems(tag, compose, sums);
  if (problems.length) throw new Error(problems.join("; "));
  return compose;
}

/**
 * The web release the Docker install uses, with its verified compose file: the
 * latest CashPilot release when it publishes the compose file and SHA256SUMS
 * approves it, else the tag pinned in pins.json (scripts/bump-pins.ts ran the
 * same check before pinning it). Each Pages build reads it again, so the page
 * follows new releases by itself. The release workflow pins the images in the
 * asset, not in the tag's tree (the tree at a tag still names the previous
 * series), so the page reads the asset and never the tree.
 */
export async function fetchWebRelease(log: (m: string) => void = console.warn): Promise<{ release: Release; compose: string }> {
  const latest = await fetchRelease(`${OWNER}/${REPOS.web}`);
  if (latest.assets.some((a) => a.name === COMPOSE_ASSET)) {
    try {
      return { release: latest, compose: await verifiedCompose(latest.tag) };
    } catch (e) {
      log(`[data] release web ${latest.tag}: ${(e as Error).message}; using the pinned ${pins.web}`);
    }
  }
  const pinned = await fetchRelease(`${OWNER}/${REPOS.web}`, pins.web);
  if (!pinned.assets.some((a) => a.name === COMPOSE_ASSET)) throw new Error(`${pins.web} has no ${COMPOSE_ASSET} asset`);
  return { release: pinned, compose: await verifiedCompose(pinned.tag) };
}

/**
 * The image references in the compose asset of the given web release, e.g.
 * drumsergio/cashpilot:3.6. Fails when an image is not from the release's own
 * series (v3.6.0 must pull :3.6 or :3.6.x), so the page can never label one
 * version and install another.
 */
export function composeImages(tag: string, compose: string): { ui: string; worker: string } {
  const ui = compose.match(/image:\s*(drumsergio\/cashpilot:[^\s"']+)/)?.[1];
  const worker = compose.match(/image:\s*(drumsergio\/cashpilot-worker:[^\s"']+)/)?.[1];
  if (!ui || !worker) throw new Error(`image tags not found in the ${COMPOSE_ASSET} of ${tag}`);
  for (const image of [ui, worker]) {
    const problem = seriesMismatch(tag, image);
    if (problem) throw new Error(problem);
  }
  return { ui, worker };
}

/** The asset URL of a release's compose file. */
export const composeAssetUrl = (tag: string) => `https://github.com/${OWNER}/${REPOS.web}/releases/download/${tag}/${COMPOSE_ASSET}`;

/** Why an image tag does not belong to a release's series, or null when it does. */
export function seriesMismatch(releaseTag: string, image: string): string | null {
  const series = releaseTag.match(/^v?(\d+)\.(\d+)\./);
  // A digest-pinned image (name:tag@sha256:...) keeps its tag before the "@".
  const imageTag = image.split("@")[0].split(":").pop() ?? "";
  if (!series) return `release tag ${releaseTag} is not a version`;
  const want = `${series[1]}.${series[2]}`;
  if (imageTag === want || imageTag.startsWith(`${want}.`)) return null;
  return `${image} in the compose file of ${releaseTag} is not from the ${want} series`;
}

/**
 * Fetches every part on its own. A part that fails comes back as undefined, so
 * the caller can take that part from the snapshot and keep the rest live.
 */
export async function fetchLive(log: (m: string) => void = console.warn): Promise<Partial<SiteData>> {
  const attempt = async <T>(label: string, fn: () => Promise<T>): Promise<T | undefined> => {
    try {
      return await fn();
    } catch (e) {
      log(`[data] ${label}: ${(e as Error).message}`);
      return undefined;
    }
  };

  const [catalog, starsList, pullsUi, pullsWorker, webRelease, desktop, android, mcp, ratingRules, collectors, secureVm] = await Promise.all([
    attempt("catalog", fetchCatalog),
    attempt("stars", async () =>
      Object.fromEntries(
        await Promise.all(
          (Object.keys(REPOS) as RepoKey[]).map(async (k) => [k, (await gh(`repos/${OWNER}/${REPOS[k]}`)).stargazers_count]),
        ),
      ) as Record<RepoKey, number>,
    ),
    attempt("pulls ui", () => fetchPulls("drumsergio/cashpilot")),
    attempt("pulls worker", () => fetchPulls("drumsergio/cashpilot-worker")),
    attempt("release web", () => fetchWebRelease(log)),
    attempt("release desktop", () => fetchRelease(desktopRelease.repo, desktopRelease.tag)),
    fetchAndroidRelease(log),
    attempt("release mcp", () => fetchRelease(`${OWNER}/${REPOS.mcp}`)),
    attempt("rating rules", fetchRatingRules),
    attempt("collectors", fetchCollectors),
    attempt("secure vm", fetchSecureVm),
  ]);
  const web = webRelease?.release;
  // The checksums of the exact release whose sizes we show, not of "latest".
  const sums = desktop
    ? await attempt("desktop SHA256SUMS", async () =>
        parseSha256Sums(
          await (await get(releaseFile(desktopRelease.repo, desktop.tag, files.sums))).text(),
        ),
      )
    : undefined;
  const images = webRelease ? await attempt("compose images", async () => composeImages(webRelease.release.tag, webRelease.compose)) : undefined;
  // A network failure can use the local snapshot. An invalid published record must stop the build.
  const record = catalog ? await attempt("project payouts", () => raw(REPOS.web, "main", PAYOUTS_DOC)) : undefined;
  const projectPayouts = catalog && record !== undefined ? projectPayoutSlugs(record, catalog.services) : undefined;
  // A 404 means "not published yet", which is an answer, not a failure.
  const agentsDoc = await attempt("docs for-ai-agents", async () => {
    const res = await fetch(AGENTS_DOC_URL, { method: "HEAD", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.status >= 500) throw new Error(`${res.status} for ${AGENTS_DOC_URL}`);
    return res.ok;
  });

  const out: Partial<SiteData> = { fetchedAt: new Date().toISOString() };
  if (catalog) {
    out.services = catalog.services;
    out.catalogI18n = catalog.catalogI18n;
  }
  if (starsList) out.stars = starsList;
  if (pullsUi !== undefined && pullsWorker !== undefined) out.pulls = { ui: pullsUi, worker: pullsWorker };
  // The releases, their checksums and the compose images go together or not at
  // all: live hashes next to a snapshot version would look like a tampered file.
  if (web && desktop && android && mcp && sums && Object.keys(sums).length && images) {
    out.releases = { web, desktop, android, mcp };
    out.desktopSha256 = sums;
    out.images = images;
  }
  if (agentsDoc !== undefined) out.agentsDoc = agentsDoc;
  if (ratingRules) out.ratingRules = ratingRules;
  if (collectors) out.collectors = collectors;
  if (secureVm) out.secureVm = secureVm;
  if (projectPayouts) out.projectPayouts = projectPayouts;
  return out;
}
