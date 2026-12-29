// Every outside URL the site links to, in one place.
import pins from "../data/pins.json";

export const GH = "https://github.com/GeiserX";
export const DOCS = "https://geiserx.github.io/CashPilot";
export const SITE = "https://cashpilot.club";
export const CONTACT_EMAIL = "info@cashpilot.club";

// Every link to the main repo builds on this line, so a repo rename changes only it.
const MAIN_REPO = `${GH}/CashPilot`;

export const repo = {
  web: MAIN_REPO,
  desktop: `${GH}/CashPilot-Desktop`,
  android: `${GH}/CashPilot-android`,
  mcp: `${GH}/cashpilot-mcp`,
  ha: `${GH}/cashpilot-ha`,
  site: `${GH}/cashpilot-web`,
  discussions: `${MAIN_REPO}/discussions`,
  trademark: `${GH}/CashPilot-web/blob/main/TRADEMARK.md`,
};

// The closed test on Google Play. The store page answers 404 to anyone who has
// not joined the group and the test first.
export const androidTest = {
  group: "https://groups.google.com/g/geiserx-android-testers",
  test: "https://play.google.com/apps/testing/club.cashpilot.android",
  store: "https://play.google.com/store/apps/details?id=club.cashpilot.android",
  issues: `${repo.android}/issues`,
};

export const files = {
  winInstaller: "CashPilot-Desktop-windows-amd64-setup.exe",
  winPortable: "CashPilot-Desktop-windows-amd64.exe",
  winArmInstaller: "CashPilot-Desktop-windows-arm64-setup.exe",
  winArmPortable: "CashPilot-Desktop-windows-arm64.exe",
  mac: "CashPilot-Desktop-darwin-arm64.zip",
  macIntel: "CashPilot-Desktop-darwin-amd64.zip",
  linux: "CashPilot-Desktop-linux-amd64.tar.gz",
  linuxArm: "CashPilot-Desktop-linux-arm64.tar.gz",
  // The Desktop files share a release with the server, whose own list is SHA256SUMS.
  sums: "CashPilot-Desktop-SHA256SUMS",
  apk: "app-release.apk",
} as const;

/** Every Desktop file the download page links to. */
export const desktopFiles = [
  files.winInstaller,
  files.winPortable,
  files.winArmInstaller,
  files.winArmPortable,
  files.mac,
  files.macIntel,
  files.linux,
  files.linuxArm,
] as const;

/**
 * Desktop 4 still lacks a few things 2.3.0 has, and the download page says so
 * for whatever version is pinned. Remove the note, not just the pin, once
 * UPGRADING.md no longer lists them.
 */
export const desktopLimits = {
  limitsUrl: `${MAIN_REPO}/blob/main/UPGRADING.md#what-the-desktop-app-cannot-do-yet`,
  oldUrl: `${repo.desktop}/releases/tag/v2.3.0`,
};

/** Where the Desktop downloads come from: a GitHub repo ("owner/name") and one of its release tags. */
export interface DesktopPin {
  repo: string;
  tag: string;
}

/**
 * Reads the `desktop` entry of pins.json. That one entry names both the repo
 * that publishes the Desktop files and the tag, so moving every Desktop link to
 * another repo is a one-line change there.
 */
export function desktopPin(p: unknown): DesktopPin {
  const d = (p as { desktop?: { repo?: unknown; tag?: unknown } } | null)?.desktop;
  if (!d || typeof d.repo !== "string" || !/^[\w.-]+\/[\w.-]+$/.test(d.repo) || typeof d.tag !== "string" || !d.tag)
    throw new Error('src/data/pins.json: "desktop" must be { "repo": "owner/name", "tag": "<release tag>" }');
  return { repo: d.repo, tag: d.tag };
}

/** The pinned Desktop release. */
export const desktopRelease = desktopPin(pins);

/** The file a release publishes, by its exact tag. */
export const releaseFile = (repoSlug: string, tag: string, name: string) =>
  `https://github.com/${repoSlug}/releases/download/${tag}/${name}`;

/** The release list of the repo that publishes the Desktop downloads. */
export const desktopReleases = (repoSlug: string = desktopRelease.repo) => `https://github.com/${repoSlug}/releases`;

/**
 * Download links by exact release tag, so the version, sizes and checksums on
 * the page always describe the file the button gives. Desktop's tag is pinned in
 * src/data/pins.json; Android's comes from fetchAndroidRelease. A `releases/latest/download/...` link would move to a new release the
 * moment it publishes, before anyone checked its files.
 */
export function downloadsFor(desktopTag: string, androidTag: string, desktopRepo: string = desktopRelease.repo) {
  const desktop = (name: string) => releaseFile(desktopRepo, desktopTag, name);
  return {
    winInstaller: desktop(files.winInstaller),
    winPortable: desktop(files.winPortable),
    winArmInstaller: desktop(files.winArmInstaller),
    winArmPortable: desktop(files.winArmPortable),
    mac: desktop(files.mac),
    macIntel: desktop(files.macIntel),
    linux: desktop(files.linux),
    linuxArm: desktop(files.linuxArm),
    sums: desktop(files.sums),
    apk: `${repo.android}/releases/download/${androidTag}/${files.apk}`,
  };
}

/**
 * Docs links in one site locale. The docs build every page in each of the
 * site's locales at /<locale>/ (a page not translated yet is the English page
 * with a note in that language), and translated pages keep the English heading
 * ids, so a link only changes its base. Pages take theirs from
 * docsFor(t.locale.code); `docs` is the English set.
 */
export function docsFor(locale: string) {
  const base = locale === "en" ? DOCS : `${DOCS}/${locale}`;
  return {
    home: `${base}/`,
    gettingStarted: `${base}/getting-started/`,
    // "2. Open the dashboard": the SSH tunnel for a headless server, since the dashboard listens on loopback only.
    headlessAccess: `${base}/getting-started/#2-open-the-dashboard`,
    // Docker with the Compose plugin, its minimum version, and the RAM CashPilotClub needs.
    prerequisites: `${base}/getting-started/#prerequisites`,
    uninstall: `${base}/uninstall/`,
    incomeExport: `${base}/income-export/`,
    appStores: `${base}/app-stores/`,
    unraid: `${base}/app-stores/#unraid-community-applications`,
    truenas: `${base}/app-stores/#truenas-scale`,
    casaos: `${base}/app-stores/#casaos`,
    arm: `${base}/arm/`,
    runningCosts: `${base}/fleet/#running-costs`,
    miningDevices: `${base}/mining-devices/`,
    fleet: `${base}/fleet/`,
    proxies: `${base}/proxies/`,
    guides: `${base}/guides/`,
    guide: (slug: string) => `${base}/guides/${slug}/`,
    ratings: `${base}/ratings/`,
    homeSecurity: `${base}/home-network-security/`,
    isolation: `${base}/isolation/`,
    threatModel: `${base}/threat-model/`,
    // The Desktop README's "Code signing policy" section: what is signed, and how.
    signingPolicy: `${repo.desktop}#code-signing-policy`,
    securityDefaults: `${base}/security-defaults/`,
    securityLayers: `${base}/security-layers/`,
    secureVm: `${base}/secure-vm/`,
    isolationCheck: `${base}/isolation-check/`,
    threatModelLimits: `${base}/threat-model/#limits`,
    comparison: `${base}/comparison/`,
    discontinued: `${base}/discontinued-services/`,
    comparisonOutbound: `${base}/comparison/#side-by-side`,
    forAgents: `${base}/for-ai-agents/`,
    // The add-on layers on the security page.
    vlan: `${base}/home-network-security/#1-give-it-its-own-network-segment`,
    separateMachine: `${base}/home-network-security/#4-dont-run-it-next-to-what-you-cannot-lose`,
    privateDashboard: `${base}/home-network-security/#3-keep-cashpilots-control-plane-private`,
    encryptionKey: `${base}/encryption-key/`,
    earnerSecrets: `${base}/earner-secrets/`,
    routeAtDeploy: `${base}/proxies/#route-a-service-at-deploy`,
    // The security page's "banned by design" list.
    neverDo: `${base}/security/#banned-by-design`,
  };
}
export const docs = docsFor("en");

/** Fixed commit SHA on GeiserX/CashPilot main for security code & test permalinks. */
export const SECURITY_PROOF_SHA = "b9ea4df631f0aa270acd1640784cc184e7370254";
export const cashPilotBlob = (pathAndLines: string) =>
  `${repo.web}/blob/${SECURITY_PROOF_SHA}/${pathAndLines}`;

export const securityLinks = {
  policy: `${repo.web}/blob/main/SECURITY.md`,
  verifyImage: `${repo.web}/blob/main/SECURITY.md#verify-an-image`,
  advisoryWeb: `${repo.web}/security/advisories/new`,
  advisorySite: `${GH}/CashPilot-web/security/advisories/new`,
  securityTxt: "/.well-known/security.txt",
  scorecard: `https://scorecard.dev/viewer/?uri=${repo.web.replace("https://", "")}`,
  bestPractices: "https://www.bestpractices.dev/en/projects/17887",
  rivals: {
    money4band: "https://github.com/MRColorR/money4band/tree/af9d903e1908f5e7fc205ab6871bad2e0ca51f28",
    igm: "https://github.com/XternA/income-generator/tree/79f019398b3c5aceecd9a4c00431a21986f7a7e5",
    igmGuard: "https://github.com/XternA/income-generator/blob/79f019398b3c5aceecd9a4c00431a21986f7a7e5/scripts/runtime/guard/guard.sh#L149-L189",
    internetIncome: "https://github.com/engageub/InternetIncome/tree/91c33890e8c93899e16f9e6bf82e75d9ff42a89b",
    cashFactory: "https://github.com/OlivierGaland/CashFactory/tree/0ff4bd0c3b020d82c91e095db43ba5c9e356ac94",
  },
};

/** The project's official social accounts. */
export const social = {
  x: "https://x.com/CashPilotClub",
  xHandle: "@CashPilotClub",
  discord: "https://discord.gg/UzsZYAh2yk",
  youtube: "https://www.youtube.com/@CashPilotClub",
  instagram: "https://www.instagram.com/cashpilot.club/",
  tiktok: "https://www.tiktok.com/@cashpilot.club",
  reddit: "https://www.reddit.com/r/CashPilotClub/",
};

export const feeds = {
  releases: `${repo.web}/releases.atom`,
};

export const rivals = {
  money4band: "https://github.com/MRColorR/money4band",
  igm: "https://github.com/XternA/income-generator",
  igmGuardRelease: "https://github.com/XternA/income-generator/releases/tag/3.0.0-beta.10",
  internetIncome: "https://github.com/engageub/InternetIncome",
  cashFactory: "https://github.com/OlivierGaland/CashFactory",
};

export const cloudflarePrivacy = "https://www.cloudflare.com/privacypolicy/";
export const githubPrivacy = "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

/**
 * The compose file a web release publishes as an asset. The release workflow
 * pins the images in this file after it tags, so the file in the tag's tree
 * still names the previous series and must never be linked.
 */
export const composeUrl = (tag: string) => `${repo.web}/releases/download/${tag}/docker-compose.yml`;
/** The same file, for the "read it first" link. */
export const composeView = composeUrl;
/** The checksum list a web release publishes beside its compose file. */
export const composeSumsUrl = (tag: string) => `${repo.web}/releases/download/${tag}/SHA256SUMS`;
/**
 * The SHA256SUMS line the install command needs (an ERE for its grep, and a JS
 * regex for bump-pins): lower-case hex, two spaces, no binary marker.
 */
export const COMPOSE_SUM_LINE = "^[0-9a-f]{64}  docker-compose[.]yml$";
/**
 * Keep the shell in cashpilot for the token command. Verify the release asset
 * in a private directory before linking it into place without overwriting a
 * local file. An existing regular file must pass the same check.
 */
export const composeInstall = (tag: string) => {
  const url = composeUrl(tag);
  const sums = composeSumsUrl(tag);
  return `mkdir -p cashpilot &&
cd cashpilot &&
(
  check_compose() {
    if command -v sha256sum >/dev/null 2>&1; then
      sha256sum -c -
    else
      shasum -a 256 -c -
    fi
  } &&
  tmp=$(mktemp -d .install.XXXXXX) &&
  trap 'rm -rf "$tmp"' EXIT &&
  curl -fsSL --proto '=https' ${sums} -o "$tmp/SHA256SUMS" &&
  grep -E '${COMPOSE_SUM_LINE}' "$tmp/SHA256SUMS" > "$tmp/check" &&
  if [ ! -e docker-compose.yml ] && [ ! -L docker-compose.yml ]; then
    curl -fsSL --proto '=https' ${url} -o "$tmp/docker-compose.yml" &&
    (cd "$tmp" && check_compose < check) &&
    ln "$tmp/docker-compose.yml" .
  fi &&
  [ -f docker-compose.yml ] && [ ! -L docker-compose.yml ] &&
  check_compose < "$tmp/check" &&
  docker compose -f docker-compose.yml up -d --pull missing
)`;
};
/**
 * Shows the one-time setup token. It names the same compose file the install
 * command launched, so a COMPOSE_FILE in the environment cannot point it at
 * another project. Run it in the cashpilot folder the install left the shell in.
 */
export const composeTokenCmd = `docker compose -f docker-compose.yml logs cashpilot-ui | grep -i "setup token"`;
/**
 * The tunnel the getting-started guide gives for a headless server: the compose
 * file publishes the dashboard on 127.0.0.1 only (CASHPILOT_BIND_ADDR).
 */
export const sshHost = "user@server.example";
export const sshTunnel = `ssh -L 8080:localhost:8080 ${sshHost}`;
