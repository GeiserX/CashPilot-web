<p align="center">
  <img src="docs/images/banner.svg" alt="CashPilot Club: every earner, every box, one view" width="100%">
</p>

<h1 align="center">CashPilot Club website</h1>

<p align="center">
  <a href="https://github.com/GeiserX/CashPilot-web/actions/workflows/pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/GeiserX/CashPilot-web/pages.yml?style=flat-square&label=deploy" alt="Deploy"></a>
  <a href="https://github.com/GeiserX/CashPilot-web/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/GeiserX/CashPilot-web/ci.yml?style=flat-square&label=CI" alt="CI"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/GeiserX/CashPilot-web"><img src="https://api.scorecard.dev/projects/github.com/GeiserX/CashPilot-web/badge" alt="OpenSSF Scorecard"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/GeiserX/CashPilot-web?style=flat-square" alt="License"></a>
</p>

<p align="center"><strong>Every earner, every box, one view.</strong></p>

The source of https://cashpilot.club, the website of [CashPilot Club](https://github.com/GeiserX/CashPilot), formerly CashPilot. CashPilot Club is a self-hosted dashboard for bandwidth sharing, DePIN, mining, GPU compute and storage earners. It tracks them across servers, desktops and phones, and it can fence these apps off from your home network, so they reach the internet and nothing else. The site has a landing page, downloads for every system, the referral disclosure, and the privacy and disclaimer pages. The site is static with a dark theme. Self-hosted Umami counts visits without cookies.

## Build

Needs Bun 1.3 and Node 22.23 or newer.

```sh
bun install
bun run build          # type check, then build to dist/
bun run preview        # serve dist/ the way GitHub Pages does
```

The build reads live data from GitHub and Docker Hub: the service catalog, star counts, Docker pulls, release versions, file sizes and checksums. Set `GITHUB_TOKEN` to avoid the API rate limit. Locally, any part it cannot fetch comes from `src/data/snapshot.json`, so the build also works offline. In CI (`CI` set) a part that cannot be fetched fails the build, so the last good deploy stays live. `CASHPILOT_OFFLINE=1` skips the network. `bun run data:snapshot` refreshes the snapshot.

Provider Pulse marks a provider as having paid the project when the project's published payout record (`docs/research/our-payouts.md` in GeiserX/CashPilot) has a confirmed receipt date for it. The build reads that page with the catalog, so record a new receipt there, not here. A receipt that names no catalog service fails the build. Catalog ratings and community reports are separate from this list.

Every download button links one exact release tag, so the version, sizes and checksums on the page always match the file.

The Android button follows new releases by itself. Each build, at least once a day, takes the newest stable CashPilot-android release that has `app-release.apk` attached. If GitHub gives no usable answer, the build uses the Android tag in `src/data/pins.json`, so that tag is only the fallback and may be older.

The Desktop button uses the tag pinned in `src/data/pins.json`. `.github/workflows/bump-pins.yml` checks every hour for new CashPilot, Desktop and Android releases. When one is out and every file the site links for it answers HTTP 200, it opens a PR that moves the pin. A release with a missing file is not pinned, and the run fails with the file named. The `desktop` entry names its repo too, and a release of that repo with no `CashPilot-Desktop-*` file (a server-only release) is never the Desktop pin. `bun scripts/bump-pins.ts --dry-run` runs the same check locally.

### Checks

```sh
bun run i18n:check     # placeholder and HTML mismatches; --strict: no missing keys; --all: all 20 files
bun run screenshots    # full-page shots at 1440 and 390 px into screenshots/; allows the self-hosted Umami script and fails on other external requests
bun run a11y           # axe-core WCAG 2.2 AA on every page; fails on any violation
bun run overflow       # fails when a page scrolls sideways, from 320 to 1440 px
```

`screenshots` and `a11y` need a Playwright Chromium (`bunx playwright install chromium`) and a build in `dist/`.

## Languages

Every visible string lives in `src/i18n/<locale>.json`, with the same keys as `en.json`. `en.json` is frozen: translators add locale files only. The 20 locales are listed in `src/i18n/locales.ts`. A locale is built when its file exists, at `/<locale>/` (English at `/`). A key missing from a locale shows in English, and `i18n:check` lists it. Keep `{placeholders}`, HTML tags and link targets exactly as in English: the check fails otherwise.

`i18n/source-hashes/<locale>.json` records, for each key, the hash of the English string that the translation was made from. The hash is the first 12 hex digits of the SHA-256 of the English string, as `scripts/i18n_check.py` in GeiserX/CashPilot computes it. When an English string changes, its hash no longer matches, and the nightly translation sync (`scripts/i18n-sync/` in GeiserX/CashPilot) opens a PR with the new translation. After you change a translation by hand, record its hash from a CashPilot checkout, for that locale only: `python3 ../CashPilot/scripts/i18n_check.py src/i18n/en.json src/i18n/<locale>.json --hashes-dir i18n/source-hashes --restamp '<key>'`. Never pass every locale file here: the command would mark the key current in every locale, also where the translation still says the old English.

The picker shows once a second locale exists. It remembers the choice in `localStorage` only. On the first visit to an English page, a small inline script sends the visitor to the best match for the browser's languages (`es-MX` gets `es`, `pt-PT` gets `pt-BR`). After that, a stored choice wins and the browser language is only suggested. Bots, visitors without JavaScript and browsers that block storage get English.

Service strings from the catalog (the bonus and the minimum payout) are translated in CashPilot's `services/_i18n/<locale>.yml` and read at build time with the catalog. A translation whose source hash no longer matches the English string, or that drops a referral code the English names, shows English.

## Layout

| Path | What |
| --- | --- |
| `src/pages/[...locale]/` | The pages, generated once per locale |
| `src/components/` | Header, footer, download panels, frames, small parts |
| `src/data/` | Build-time data fetcher and the offline snapshot |
| `src/lib/links.ts` | Every outside URL |
| `src/assets/shots/` | Product screenshots, cropped by `scripts/prepare-images.ts` |
| `public/` | `CNAME`, favicon, link preview image (`scripts/make-og.ts`), films, first-run video and their posters (`media/`) |

To recapture the first-run walkthrough, run `bun scripts/record-onboarding.ts --cashpilot-dir ../CashPilot`. The script starts a throwaway demo instance via `uv run python scripts/ui_demo_seed.py`, records `http://127.0.0.1:8101/onboarding` at 1280 × 800 (2× scale) in dark mode with the demo account and a masked setup token, captures the welcome screen as `public/media/onboarding-poster.webp`, and downscales the recording to a silent H.264 MP4 (`public/media/onboarding.mp4`) with `+faststart`. You can also point it at an already running instance with `--url` and `--token`.

## Deploy

`.github/workflows/pages.yml` builds and deploys to GitHub Pages on every push to `main`, once a day and on demand. The custom domain is `cashpilot.club` (`public/CNAME`).

A sibling release workflow can send a `release` repository dispatch (`event_type: release`, a token with `repo` scope) to start the bump check at once instead of at the next hour. GitHub turns off scheduled workflows after 60 days without a commit here; re-enable them in the Actions tab.

## Rules for content

- No earnings figure stated as typical.
- A referral note next to every block of provider links, and every referral link listed on `/referrals/`.
- No personal data about anyone. Credit "CashPilot Club contributors".
- Self-hosted Umami counts site visits without cookies. There are no newsletters or tracking pixels.

## Useful tools & discounts

If you are building or growing a CashPilot Club setup, these tools and discounts pair well with it:

- **[Seeed Studio](https://www.seeedstudio.com/?ref=z9chjIn)** — single-board computers and sensors to run earners at home.
- **[FreshMiners](https://freshminers.com/?ref=35)** — mining hardware for the mining earners.
- **[CoinTracking](https://cointracking.info?ref=G962413)** — track what your earners pay out; **10% off** paid plans with code `G962413`.
- **[CoinLedger](https://coinledger.io?fpr=yzipn7)** — crypto tax forms for your earner payouts; **10% off** with code `CRYPTOTAX10`.
- **[Koinly](https://koinly.io/?via=FFF185D5)** — crypto tax reports from your wallets and exchanges.
- **[BitBox](https://bitbox.swiss/?ref=zqjjajhn)** — a hardware wallet to hold the crypto your earners pay.
- **[Better Stack](https://betterstack.com/?ref=b-kcns)** — uptime monitoring and alerts for the boxes that run your earners.
- More tools and discounts across GeiserX projects: **[geiserx.github.io/referrals](https://geiserx.github.io/referrals/)**.

<sub>Some links above may be affiliate links — if you use them, the author may earn a small commission at no extra cost to you, which helps keep this project maintained. Direct support: [GitHub Sponsors](https://github.com/sponsors/geiserx) · [Buy Me a Coffee](https://www.buymeacoffee.com/geiser).</sub>

## License & Trademark

- Code: [GPL-3.0-or-later](LICENSE). CashPilot Club contributors.
- Name and logo: [TRADEMARK.md](TRADEMARK.md).
