# AGENTS.md: cashpilot.club

The website of CashPilotClub (formerly CashPilot; the repos, images and identifiers keep the old name). Astro, static, built by `.github/workflows/pages.yml` and served by GitHub Pages at https://cashpilot.club. The README explains the build, the checks, the 20 languages and the layout; read it first.

## Commands

```sh
bun install --frozen-lockfile
bun run i18n:check --strict --all   # every locale has every key
bun run build                       # astro check, then build to dist/
bun run a11y && bun run overflow    # need a build and a Playwright Chromium
```

## Rules

- Referral links are how the project is funded. Every provider link on the site carries the project's referral code; never add a provider link without one. The referrals page lists only what the user gets, plus the one disclosure line.
- A "provider" is an earning service in the CashPilot catalog, and its links always carry the code. Shop and host links (`src/lib/shops.ts`) may stay plain until the project has a code with them; then only the paid link shows, labelled "Paid link". Never show a plain or "direct" link beside an affiliate link: `bun run links:check` fails the build when a paid link shares its block (`p`, `li`, a table cell or row, or the same parent element) with a link to the same site, or when a page with a paid link uses a banned phrase. It cannot see two links that sit side by side only through CSS, so review layout changes by eye too.
- The referral codes come from the live CashPilot catalog (`services/**/*.yml` in GeiserX/CashPilot), read at build time. Fix a code there, not here. The only codes kept here are the typed ones in `src/lib/typed-codes.ts`, and the build checks them against the catalog.
- Every visible string lives in `src/i18n/<locale>.json`. A new key goes into all 20 files in the same change.
- The Android download follows the newest stable CashPilot-android release that has the APK (`fetchAndroidRelease` in `src/data/fetch.ts`); never edit its version by hand. The other download links point at the release tags in `src/data/pins.json`, where the Android tag is only the fallback. The pins change through the PRs of `bump-pins.yml`, which open only after every linked file answers HTTP 200. The `desktop` entry names the repo as well as the tag (`{ "repo": "GeiserX/CashPilot-Desktop", "tag": ... }`), and every Desktop link reads it, so moving the downloads to another repo is a one-line change there.
- No earnings figure stated as typical. Self-hosted Umami is the only analytics service. It uses no cookies. No personal data about anyone.
- Dark theme only. Pinned versions, never `:latest`.
- Build and screenshot on a build box, not a laptop that runs other work.
- The tracker needs bd 1.2.2 or newer: the Codex hooks in `.codex/hooks.json` call `bd codex-hook`, which older versions lack.

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:970c3bf2 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/SYNC_CONCEPTS.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   bd dolt push
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->

<!-- BEGIN BEADS CODEX SETUP: generated by bd setup codex -->
## Beads Issue Tracker

Use Beads (`bd`) for durable task tracking in repositories that include it. Use the `beads` skill at `.agents/skills/beads/SKILL.md` (project install) or `~/.agents/skills/beads/SKILL.md` (global install) for Beads workflow guidance, then use the `bd` CLI for issue operations.

### Quick Reference

```bash
bd ready                # Find available work
bd show <id>            # View issue details
bd update <id> --claim  # Claim work
bd close <id>           # Complete work
bd prime                # Refresh Beads context
```

### Rules

- Use `bd` for all task tracking; do not create markdown TODO lists.
- Run `bd prime` when Beads context is missing or stale. Codex 0.129.0+ can load Beads context automatically through native hooks; use `/hooks` to inspect or toggle them.
- Keep persistent project memory in Beads via `bd remember`; do not create ad hoc memory files.

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/SYNC_CONCEPTS.md for details and anti-patterns.
<!-- END BEADS CODEX SETUP -->
