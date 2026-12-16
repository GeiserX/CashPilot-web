// Moves the pinned release tags in src/data/pins.json to each repo's latest
// release, but only after every file the site links for that release answers
// HTTP 200 on its exact URL. Run by .github/workflows/bump-pins.yml, which
// opens a PR when this changes the file.
//
//   bun scripts/bump-pins.ts            check and write pins.json
//   bun scripts/bump-pins.ts --dry-run  check only
//
// Exit 1 when a newer release exists but one of its files is missing: that
// release is not pinned, and the red run says which file failed. A repo whose
// release passes is still bumped.
//
// The Desktop files come from the repo named in the pins.json "desktop" entry.
// When that repo also publishes releases without any Desktop file (CashPilot
// server releases), those are skipped: only a release with a CashPilot-Desktop-*
// file can be the Desktop pin.
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { OWNER, REPOS, parseSha256Sums } from "../src/data/fetch";
import { files, repo, composeUrl, composeView, composeSumsUrl, COMPOSE_SUM_LINE, desktopPin, releaseFile, type DesktopPin } from "../src/lib/links";

const PINS = "src/data/pins.json";
type Pinned = "desktop" | "android" | "web";
export interface Pins {
  desktop: DesktopPin;
  android: string;
  web: string;
}

/** Parses pins.json, and fails on a malformed entry instead of writing a bad bump. */
export function parsePins(text: string): Pins {
  const p = JSON.parse(text);
  for (const k of ["android", "web"] as const)
    if (typeof p?.[k] !== "string" || !p[k]) throw new Error(`src/data/pins.json: "${k}" must be a release tag`);
  return { desktop: desktopPin(p), android: p.android, web: p.web };
}

/**
 * Writes pins.json with the "desktop" entry on one line, so moving the Desktop
 * downloads to another repo stays a one-line diff.
 */
export function formatPins(p: Pins): string {
  const d = `{ "repo": ${JSON.stringify(p.desktop.repo)}, "tag": ${JSON.stringify(p.desktop.tag)} }`;
  return `{\n  "desktop": ${d},\n  "android": ${JSON.stringify(p.android)},\n  "web": ${JSON.stringify(p.web)}\n}\n`;
}

/** The fields of a GitHub release this script reads. */
export interface GhRelease {
  tag_name: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string | null;
  assets?: { name: string }[];
}

/** Whether a release publishes any Desktop file. A CashPilot server release has none. */
export const hasDesktopFiles = (r: GhRelease) => (r.assets ?? []).some((a) => a.name.startsWith("CashPilot-Desktop-"));

/**
 * The release to pin for Desktop: the repo's latest release when it has a
 * Desktop file (always so in GeiserX/CashPilot-Desktop), else the newest
 * published, non-draft, non-prerelease release that has one. Null when no
 * release has one. A release with only some Desktop files is still picked, so
 * the URL checks fail loudly on the missing ones.
 */
export function pickDesktopRelease(latest: GhRelease | null, recent: GhRelease[]): GhRelease | null {
  if (latest && hasDesktopFiles(latest)) return latest;
  const candidates = recent
    .filter((r) => !r.draft && !r.prerelease && r.published_at && hasDesktopFiles(r))
    .sort((a, b) => Date.parse(b.published_at!) - Date.parse(a.published_at!));
  return candidates[0] ?? null;
}

const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "cashpilot-web-bump" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function api<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com/${path}`, { headers, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${res.status} reading ${path}`);
  return (await res.json()) as T;
}

const latestTag = async (repoSlug: string) => (await api<GhRelease>(`repos/${repoSlug}/releases/latest`)).tag_name;

async function latestDesktopTag(repoSlug: string): Promise<string> {
  const latest = await api<GhRelease>(`repos/${repoSlug}/releases/latest`);
  // The release list is read only when the latest release has no Desktop file.
  const recent = hasDesktopFiles(latest) ? [] : await api<GhRelease[]>(`repos/${repoSlug}/releases?per_page=100`);
  const pick = pickDesktopRelease(latest, recent);
  if (!pick) throw new Error(`no release of ${repoSlug} publishes a CashPilot-Desktop-* file`);
  return pick.tag_name;
}

/** The final status after redirects. GitHub release files redirect to their storage host. */
async function status(url: string): Promise<number> {
  for (let i = 1; ; i++) {
    try {
      const init = { headers: { "User-Agent": "cashpilot-web-bump" }, signal: AbortSignal.timeout(30_000) };
      let res = await fetch(url, { ...init, method: "HEAD" });
      // A server that does not take HEAD gets a GET.
      if (res.status === 405) res = await fetch(url, init);
      await res.body?.cancel();
      const code = res.status;
      if (code < 500 || i >= 3) return code;
    } catch (e) {
      if (i >= 3) throw e;
    }
    await new Promise((r) => setTimeout(r, 1000 * i));
  }
}

/** The body of a file the page reads, or an error: a failed read never counts as checked. */
async function text(url: string): Promise<string> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "cashpilot-web-bump" }, signal: AbortSignal.timeout(30_000) });
      if (res.ok) return await res.text();
      if (res.status < 500 || i >= 3) throw new Error(`${res.status} ${url}`);
    } catch (e) {
      if (i >= 3 || String(e).includes(" http")) throw e;
    }
    await new Promise((r) => setTimeout(r, 1000 * i));
  }
}

/** Every URL the site links for this release, plus what the page reads from it. */
export async function linkedUrls(key: Pinned, tag: string, desktopRepo: string): Promise<{ urls: string[]; problems: string[] }> {
  const problems: string[] = [];
  if (key === "desktop") {
    const names = [files.winInstaller, files.winPortable, files.mac, files.linux];
    const urls = [...names, files.sums].map((n) => releaseFile(desktopRepo, tag, n));
    // The download page prints each file's checksum from SHA256SUMS.
    const listed = parseSha256Sums(await text(releaseFile(desktopRepo, tag, files.sums)));
    for (const n of names) if (!listed[n]) problems.push(`${files.sums} of ${tag} has no line for ${n}`);
    return { urls, problems };
  }
  if (key === "android") return { urls: [`${repo.android}/releases/download/${tag}/${files.apk}`], problems };
  // web: the compose file the install command downloads, its source view, the
  // SHA256SUMS the install command checks it against, and the two images it pulls.
  const urls = [composeUrl(tag), composeView(tag), composeSumsUrl(tag)];
  // The pasted install stops unless SHA256SUMS has the exact line its grep wants.
  if (!new RegExp(COMPOSE_SUM_LINE, "m").test(await text(composeSumsUrl(tag))))
    problems.push(`SHA256SUMS of ${tag} has no docker-compose.yml line in the form the install command checks`);
  const compose = await text(composeUrl(tag));
  for (const name of ["cashpilot", "cashpilot-worker"]) {
    const m = compose.match(new RegExp(`image:\\s*drumsergio/${name}:([^\\s"']+)`));
    if (!m) problems.push(`docker-compose.yml of ${tag} names no drumsergio/${name} image`);
    else urls.push(`https://hub.docker.com/v2/repositories/drumsergio/${name}/tags/${m[1]}`);
  }
  return { urls, problems };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const pins = parsePins(readFileSync(PINS, "utf8"));
  const pinned = (key: Pinned) => (key === "desktop" ? pins.desktop.tag : pins[key]);
  const lines: string[] = [];
  const failed: string[] = [];
  let changed = false;
  for (const key of ["desktop", "android", "web"] as Pinned[]) {
    const r = key === "desktop" ? pins.desktop.repo : `${OWNER}/${REPOS[key]}`;
    // An error in one repo (a timeout, a 5xx) fails that repo only, so the
    // others still get their PR.
    try {
      const tag = key === "desktop" ? await latestDesktopTag(r) : await latestTag(r);
      if (tag === pinned(key)) {
        console.log(`${r}: ${tag} is pinned already`);
        continue;
      }
      const { urls, problems } = await linkedUrls(key, tag, pins.desktop.repo);
      for (const u of urls) {
        const code = await status(u);
        console.log(`${r} ${tag}: ${code} ${u}`);
        if (code !== 200) problems.push(`${code} ${u}`);
      }
      if (problems.length) {
        failed.push(`${r} ${tag} not pinned:\n${problems.map((p) => `  ${p}`).join("\n")}`);
        continue;
      }
      lines.push(`- ${r}: ${pinned(key)} to ${tag}, ${urls.length} links answered 200 (https://github.com/${r}/releases/tag/${tag})`);
      if (key === "desktop") pins.desktop = { ...pins.desktop, tag };
      else pins[key] = tag;
      changed = true;
    } catch (e) {
      failed.push(`${r} not checked: ${(e as Error).message}`);
    }
  }

  if (changed && !dryRun) writeFileSync(PINS, formatPins(pins));
  // The workflow reads these to name the branch and fill the PR.
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\nslug=${pins.desktop.tag}-${pins.android}-${pins.web}\n`);
    writeFileSync("bump-summary.md", lines.join("\n") + "\n");
  }
  if (lines.length) console.log(lines.join("\n"));
  if (failed.length) {
    console.error(failed.join("\n"));
    process.exit(1);
  }
}

if (import.meta.main) await main();
