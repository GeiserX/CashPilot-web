# User journeys

This file records how new visitors get on with cashpilot.club. Each test run reads it first and updates it at the end.

The last run was the December 2026 test-as-user run. Round 1 ran on 2026-12-15 against commit `5561766d`. The re-walks ran on 2026-12-16 against a build of `tau/merge-web-test3` at `0095b84`. That branch combines the fix branches listed below. Its final commit, `29507b9`, changes only one test file, so the re-walk results also apply to it. Nothing from this run is pushed or landed yet. Every fix is a local branch.

## How the run worked

- AI agents played the visitors. We call them walkers. Each walker got a persona, a goal in the visitor's own words, a done condition and a budget of 20 actions for each journey. It got no list of steps and no knowledge of the site's code or known issues.
- A separate scorer read each walk's record and scored each journey. Another agent then verified every candidate finding against the code and the built site. Verified findings got an F-number. Fixers made one local branch for each root cause. A reviewer checked each branch, and a second reviewer re-checked the review fixes.
- Fresh walkers then walked the same briefs again on the fixed build. The website briefs were byte for byte the round 1 briefs.
- Each walk ran against a local build of the site and a local copy of the CashPilot Club docs. The public sites were blocked, so links to the public docs went to the local copy. That swap is part of the test setup and does not count against the site.
- Desktop walks used Chromium at 1440 × 900. Phone walks used Chromium with touch emulation at an iPhone size.
- The "-b" walks used a second model, so that one model's habits do not decide a result.
- Before round 1, two control walks checked that a walker and the scorer can fail. A planted fault was put into a copy of the site for each one. The desktop control found its fault. The phone control walker went around its fault, so an inspection of its screenshots checked it instead. The phone control walk also noticed F36, F37 and F53. The verifier checked those three again on the site without the planted fault.

### Outcome words

| Outcome | Meaning |
| --- | --- |
| done | The walker met the done condition and broke no walker rule. |
| done with a minor issue | The walker met the done condition, but a minor problem slowed it. |
| done with help | The walker met the done condition, but it broke a walker rule on the way. Usually it took a screenshot and never read it, or it clicked something that was not in its last screenshot. The score is capped because the walker may have known more than a visitor would. |
| failed | The walker did not meet the done condition within the limits. |

## Surfaces

| Surface | Entry point |
| --- | --- |
| The website at desktop width | https://cashpilot.club/ |
| The website at phone width | The same address, on a phone-size touch screen |
| The CashPilot Club docs, reached from the site | The links that the site gives. The docs come from the CashPilot repo, so fixes to them go there. |

## Persona

**New visitor.** Knows nothing about CashPilot Club. A friend mentioned it. Has an Apple-silicon Mac that stays on and a Raspberry Pi 4, and also rents a small VPS. Reads English and Spanish. Downloads nothing and signs up for nothing. Wants to understand the project, find out how to install it on those machines, judge one earner and the risk, and find the manual.

## Journeys

The goals below are short forms of the briefs. Each journey had a budget of 20 actions.

| # | Journey | Goal | Done when |
| --- | --- | --- | --- |
| J1 | What is it, and what's the catch | Learn what it does, what it costs and how the project makes money. | The visitor can say both in two sentences, and whether it costs anything. |
| J2 | How you would install it | Learn how to install it on the Mac and on the Pi, and what each needs first. | For each machine, the visitor knows the way to install, what it needs and the first file or command. Nothing is downloaded. |
| J3 | One earner: Honeygain | Learn whether Honeygain works on a home connection, its devices per IP, its minimum payout, whether it still pays, and whether CashPilot Club gets a referral reward. | The visitor has an answer to each of the five questions. |
| J4 | See it before you install | See the dashboard with some data in it. | The visitor has seen sample data and can name two things it shows for each machine. |
| J5 | Is it safe | Find what the site says about a botnet and about a slower internet connection. | The visitor can give the site's short answer to both, and one thing CashPilot Club cannot protect against. |
| J6 | The full manual | Find the manual, and in it how to remove CashPilot Club completely. | The visitor reached the manual from the site and knows the title of the removal part. |
| J7 | In Spanish | Read what it is and how to install it in Spanish, then go back to English. | The visitor knows whether that worked in Spanish, which parts stayed in English, and whether English came back. |
| J8 | What about a VPS | Learn whether a VPS is worth it and which apps accept one. | The visitor knows how many apps accept a VPS, one by name, and what the site says about the rent. |

### Round 1 results

Run on 2026-12-15 against commit `5561766d`. Each cell gives the outcome, then the time to the first useful result in seconds. Some answers were already on screen earlier, so a short time can mean that the answer was already visible.

| # | web-nu-desk-a | web-nu-desk-b | web-nu-phone-a | web-nu-phone-b |
| --- | --- | --- | --- | --- |
| J1 | done, 62 s | done, 12 s | done with help, 20 s | done with help, 25 s |
| J2 | done with help, 7 s | done with help, 43 s | done with help, 2 s | done with help, 12 s |
| J3 | done with a minor issue, 38 s | done with help, 34 s | done with help, 7 s | done with help, 3 s |
| J4 | done with a minor issue, 16 s | done, 2 s | done with help, 9 s | done with help, 10 s |
| J5 | **failed**, 19 s | done with help, 10 s | **failed**, 2 s | **failed**, 9 s |
| J6 | done with help, 23 s | done with help, 20 s | done with help, 10 s | done with help, 7 s |
| J7 | done with help, 32 s | done with help, 23 s | done with help, 16 s | done with help, 13 s |
| J8 | done with help, 17 s | done with help, 14 s | done with help, 11 s | done with help, 12 s |

J5 failed in three of four walks. The slowdown answer was only on the home page, far down under Questions. The botnet page, the Security page and the docs FAQ did not lead to it (F28). In web-nu-desk-a, part of J7 hit a gap in the test setup: the local docs had no translations at first. That gap was fixed before the later walks.

### Re-walk results

Run on 2026-12-16 against the build of `tau/merge-web-test3` at `0095b84`. The two "-a" walks were walked again, with the same briefs, on the same model as in round 1.

| # | rw-web-desk-a | rw-web-phone-a |
| --- | --- | --- |
| J1 | done, 8 s | done, 7 s |
| J2 | done with help, 10 s | done with help, 9 s |
| J3 | done with help, 1 s | done with help, 6 s |
| J4 | done with help, 1 s | done with help, 19 s |
| J5 | done with help, 10 s | done with help, 7 s |
| J6 | done with help, 37 s | done with a minor issue, 7 s |
| J7 | done with help, 20 s | done with help, 32 s |
| J8 | done with help, 9 s | done with help, 7 s |

All 16 journeys met their done condition, and no walk reached a budget or approach limit. Both J5 journeys found "Will it slow down my internet?" and its answer, "It can.", with no third approach.

## Findings

Severity follows the test-as-user scale:

- A **blocker** stops a basic job.
- A **major** shows one fact two ways, or needs a workaround.
- A **minor** costs extra steps.
- A **cosmetic** problem has no effect on a walk.

### Fixed on a local branch, not landed yet

| Finding | Severity | What the walkers met | Fix | Re-walk |
| --- | --- | --- | --- | --- |
| F01 | blocker | Provider Pulse showed "No record" under "Paid CashPilot Club" for every provider, Honeygain too, although the project records Honeygain payments. | Branch `tau/fix-pulse-project-payouts` at `8c762ad`, not landed yet. The payout parser now reads the real record and stops the build on a malformed one. | Gone. Honeygain shows "✓ Received". |
| F07 | major | The Docker card skipped the folder that the linked guide assumes. | Branch `tau/fix-docker-card-folder` at `35acb0f`, not landed yet. The card creates and enters the `cashpilot` folder and checks the compose file against `SHA256SUMS`. `bump-pins` checks that line too. | Gone. Step 1 starts with `mkdir -p cashpilot`. |
| F25 | minor | The Pi setup said only "Open http://localhost:8080", and the headless access steps were only in the docs. | Branch `tau/fix-pi-headless-address` at `57a914b`, not landed yet. | Gone. Step 3 gives the `ssh -L` tunnel. |
| F26 | minor | The Pi card assumed Docker and left the Compose version and RAM to the guide. | Branch `tau/fix-pi-docker-prereq` at `d780d04`, not landed yet. | Partly. The card now points to the prerequisites. The minimum versions are still only in the guide. |
| F30 | minor | The home page mentioned the removal guide without a link. | Branch `tau/fix-home-removal-guide-link` at `e46c14f`, not landed yet. | Gone. |
| F52 | cosmetic | Sensors read "1 services". | Branch `tau/fix-services-plural` at `d8b5cb9`, not landed yet. | Gone. |
| F32 | minor | Spanish install links opened English docs, and the docs language menu lost the article. | Branch `tau/fix-localized-docs-links` at `1de9c76`, not landed yet. | Gone. The Spanish links open the Spanish guide. |
| F28 | minor | The slowdown answer was on the home page only. The botnet page, Security and the docs FAQ did not lead to it. | Branch `tau/fix-slowdown-answer-link` at `eb126cb`, not landed yet. The botnet page links to the answer, and the FAQ script opens it. | Gone. J5 was done in both walks. |
| F137 | minor | The phone header hid the direct link to the manual. | Branch `tau/fix-phone-header-manual-link` at `738e2ec`, not landed yet. | Gone. The header book icon opens the docs. |
| F135, F136 | minor | On a phone, the full Fleet image opened at a very small scale, and later gallery choices started off screen. | Branch `tau/fix-tour-phone-scale` at `0bb3873`, not landed yet. | Gone. |
| F140 | cosmetic | VPS prices wrapped across three lines on a phone. | Branch `tau/fix-vps-price-wrap` at `60a1596`, not landed yet. | Gone. |
| F27 | minor | Pulse used similar "verified" words for a payout rating and for a dated receipt. | Branch `tau/fix-pulse-evidence-labels` at `3d18f4e`, not landed yet. "No dated receipt" replaces "No record", in 20 languages. | Gone. Pulse explains "Payouts arrive" without a dated receipt. |
| F33 | minor | The VPS page said that many hosts forbid mining only after the list of miners. | Branch `tau/fix-vps-host-restrictions-order` at `e718101`, not landed yet. | Gone. |
| F37 | minor | The platform picker did not name the Raspberry Pi. | Branch `tau/fix-platform-picker-pi` at `6206d5f`, not landed yet. | Not checked by a re-walk. The reviewer approved it. |
| F36 | minor | The machine comparison did not say that a Desktop app computer can join a Docker fleet. | Branch `tau/fix-fleet-desktop-join` at `d654a06`, not landed yet. | Not checked by a re-walk. The reviewer approved it. |
| F53 | cosmetic | Only two of the three "Which one do I need?" headings were links. | Branch `tau/fix-comparison-heading-links` at `b2bb9a2`, not landed yet. | Not checked by a re-walk. The reviewer approved it. |

Each fix branch has a test in the repo's own test stack. On `29507b9`, 313 tests pass. The build of `0095b84` passed the i18n check, `astro check` and the link check.

### Needs a decision from the owner

| Finding | Severity | Problem | Who | Status |
| --- | --- | --- | --- | --- |
| F23 | minor | The referral wording changes who gets the reward. The home page says "the CashPilot Club project". The Shops text says "I". The Honeygain guide says "the CashPilot maintainer". Both re-walks still saw this. | The owner decides who receives referral rewards. | Open, owner decision. Branch `tau/fix-referral-beneficiary-wording` at `eec03b6`, not landed yet, names the project. It is kept out of `tau/merge-web-test3` until the owner decides. |
| F08 | major | The Fleet demo shows "Boxes 3" and "Reporting 3" above "Costs are known for 0 of 5 machines". The phone re-walk still saw this. | The owner decides the wording. The screenshot comes from the CashPilot Club dashboard, which counts devices as machines. A fix needs a change in the CashPilot repo, then a new screenshot, crop and alt text here. | `NEEDS-FIX`, owner decision. |

### Still open

These are minor or cosmetic. "Verified" means that the verifier confirmed the finding on the walked commit. "Candidate" means that only a re-walk scorer reported it.

| Problem | Severity | Status | Where the fix goes |
| --- | --- | --- | --- |
| The service count differs: the site says 66 services and the docs card says 78 (F35). | minor (the re-walk scorer proposed major) | Verified, partly. The docs card also counts retired services and does not say so. | CashPilot repo (docs) |
| The removal guide has no section for the Desktop app (F31). | minor | Verified | CashPilot repo (docs) |
| On a phone, the ARM table cuts off the Pi column until you scroll sideways (F134). | minor | Verified, partly | CashPilot repo (docs) |
| The Docker minimum versions and the RAM need are only in the guide, not on the Pi card (F26 residual). | minor | Seen in both re-walks | This repo |
| The Fleet preview ends after the first cost rows (F29). | minor | Verified. The phone re-walk saw it again. | This repo |
| VPS host links carry their own "Paid link" label, but service links rely on one disclosure line below the list (F34). | minor | Verified. Both re-walks saw it again. | This repo |
| The old name "CashPilot" stays in the Desktop file name, the docs banner, the Honeygain guide and the Spanish docs (F49). | cosmetic | Verified. The docs explain the rename. | This repo and the CashPilot repo |
| The Spanish hero shows the English dashboard image (F51). | cosmetic | Verified | This repo |
| PacketStream appears under Shops and under bandwidth sharing (F47). | cosmetic | Verified, partly | This repo |
| The Security page shows a planned demo that is not recorded yet (F50). | cosmetic | Verified. The page says so. | This repo |
| The README badge images in the docs show as broken. | cosmetic | Candidate. The cause is not known. The test setup blocked some outside hosts. | CashPilot repo (docs) |
| The ARM guide uses "A Raspberry Pi 4 or 5" as an example and says "A Pi 3, 4 or 5" elsewhere. | cosmetic | Wording only. The verifier found no real disagreement (F41, not reproduced). | CashPilot repo (docs) |
| On a phone, the "Source" links in the incident table on the botnet page are cut off at the right edge. | minor | Candidate | This repo |
| The Homebrew command in the Spanish getting-started guide is cut off on the right. | minor | Candidate | CashPilot repo (docs) |
| After the jump to the FAQ answer, the sticky header covers the "Questions" heading. | cosmetic | Candidate | This repo |
| The Docker install command is one long block. The folder and checksum steps of F07 made it longer. | minor | Candidate | This repo |
| The home page's "Raspberry Pi" link goes to the ARM reference, not to the Pi setup steps. | minor | Candidate | This repo |
| Some service labels stay in English on the Spanish pages, such as "unMineable (CPU mining, paid in your coin)". The Spanish docs menu shows "Daily rewards". | cosmetic | Candidate | This repo and the CashPilot repo |
| The Spanish getting-started guide says that the English version is newer. | minor | Candidate | CashPilot repo (docs) |
| The Honeygain guide gives two PayPal fees that do not agree: "about 15%" and "$2.02 per payment" (F04). | major | Verified. The phone re-walk saw it again. It needs the real fee from Honeygain. | CashPilot repo (docs) |

**Unverified candidate:** in both re-walks, a screenshot taken just after the click on "Will it slow down my internet?" came out black. The page text at that moment held the answer, and the next screenshot was normal. The cause is not verified. It can be the screenshot tool or the page.

## Unverified areas

- All walks used a local build and blocked the public sites. Nobody walked the live cashpilot.club or the live docs.
- Phones were emulated in Chromium. No real phone, no Safari and no Firefox were used.
- Only the two "-a" walks were walked again. The "-b" walks on the second model were not walked again.
- The re-walk build `0095b84` does not have F23 or the last test change in `29507b9`.
- The run records no change to the local docs copy for the re-walks. Docs fixes made in the CashPilot repo were therefore not walked.
- F36, F37 and F53 had no re-walk check.
- No walker downloaded or installed anything, and no walker opened a provider sign-up link. The download files and the referral targets were read, not used.
- Other planned rounds did not run on the website: its 404 page, a slow network, languages other than Spanish, other screen widths and keyboard-only use. The repo's own `bun run a11y` and `bun run overflow` checks cover some of these by script.
- Shortcuts that a walk used: the swap from public docs links to the local copy, and the time spent on a missing docs translation in round 1. Neither counts as a site problem.

## What held

- J1: every walk found what CashPilot Club does, that it has no price, no paid plan and no ads, and that providers may pay the project a referral reward.
- J3: every walk answered all five Honeygain questions.
- J4: every walk saw the dashboard sample and named two facts for each machine.
- J6: every walk reached the manual and the title "Removing CashPilot Club completely".
- J7: every walk read the overview and the install page in Spanish and got back to English. In rw-web-desk-a, the language menu worked after Back on the first try.
- J8: every walk found the 17 services that accept a VPS and the warning that a VPS "can easily earn less than" its rent.
- The two PacketStream codes are correct. `7xgZ` is the bandwidth-sharing referral. `99j1kcvrrd` is the affiliate link for buyers of proxies (commit `487f4df`). They belong to two different programmes.

## What an agent cannot judge

- How a person feels about the site: trust, worry about the botnet question, or interest in the project.
- How a real screen reader reads the site.
- How the site behaves on real phones and in other browsers.
- Numbers that need real visitors, such as how many visitors install it, or where they stop.

## Your own walk

If you are a person reading this, please walk one of the journeys above on the live site. Tell us where you paused, guessed, waited, or saw a result you did not trust.
