# Publication status (§70–§72)

Single source of truth for "how far is v1 from the stores". Updated at
every gate; the exact status lines at the bottom are the ones the final
report repeats. Success states are never conflated: ENGINEERING COMPLETE
→ DEVICE ACCEPTED → STORE READY → SUBMITTED → LIVE.

## The v1.0 candidate (2026-12-22)

What is ready and what only the owner can do. The measured page is `V1_ACCEPTANCE.md`; the table below keeps the history of the earlier gates.

| Item | State | Where |
|---|---|---|
| Store text, Vietnamese and English | written, checked by a test against Google's limits and the courses in the app | `PLAY_STORE_LISTING_V1.md` |
| Console answers, Data safety | written: no data collected, no ads, no purchases | `PLAY_STORE_LISTING.md`, `DATA_SAFETY.md` |
| Screenshots | **open**: taken from the final build; the emulator lanes of `device-acceptance.yml` keep them as artifacts | `SCREENSHOT_MANIFEST.md` |
| Tester guide, 14-day plan | written | `docs/PLAY_TESTER_GUIDE_VI.md`, `ANDROID_CLOSED_TEST_PLAN.md` |
| Name of the app (D-3) | **owner**. Until then the app keeps the name it has | `plan/OWNER-FINAL-CHECKLIST.md` |
| Play account, signing, upload, testers | **owner** | `plan/OWNER-FINAL-CHECKLIST.md` A and F |
| A walk on a real phone | **owner**; nothing in this repository comes from one | `V1_ACCEPTANCE.md` |

## Gates

| Gate | State | Evidence / what is missing |
|---|---|---|
| Engineering complete (main green, tests, content, audio provenance) | **YES** on `main`: PR #18 merged as `eaeb604` (merge commit; CI on main run 33663402877 = success); audio provenance CLOSED (runs 33648420215 and 33656665002) | `AUDIO_PROVENANCE_FINAL.md`, CI |
| Security (whole-repository audit, 2026-09-18) | **REPOSITORY HARDENED** — 0 critical / 0 high; the audit's repository patches are merged with PR #27: `SECURITY.md`, Dependabot (actions + bun), every action pinned to a commit SHA, read-only CI token with timeouts, no workflow input expanded into a shell script, Android `allowBackup` off with privacy policy 1.1, EAS artifacts kept 7 days, CSP on the website, template reset script removed. **OWNER SETTINGS PENDING** (GitHub UI, not reachable from the repository): Issues + private vulnerability reporting, a ruleset on `main` (require the six CI checks, block force-push and deletion), Dependabot alerts + security updates, secret scanning + push protection, Actions limited to GitHub/verified creators with a read-only default token | `SECURITY_AUDIT_2026-09-18.md` §4 (settings), §8 (status) |
| Identity confirmed (Option B, immutable identifiers) | **YES** — owner approved on 2026-09-08; applied with `scripts/apply-identity.ts migrate` (name Learning French with Tracy, slug `learning-french-with-tracy`, scheme `learningfrenchtracy`, iOS/Android id `com.vansyson1308.learningfrenchwithtracy`, version 1.0.0 build 1); store distribution stays BLOCKED until the store accounts exist | `release/identity.json`, `ANDROID_RC2_BASELINE.md` |
| Version reset 1.0.0 / build 1 (local source) | **DONE** by the identity migration (`expo.version` 1.0.0, iOS `buildNumber` 1, Android `versionCode` 1, `appVersionSource: local`) | `VERSIONING.md` |
| Public website (privacy, support, guide, licenses, accessibility, release) | **LIVE — verified over HTTPS from a GitHub runner.** Pages run 34164579825 on `main` `3ab6d70` (2026-09-07 21:51 UTC): build, deploy (GitHub deployment to `github-pages`) and the `verify` job (job 101873083688) all succeeded — `scripts/verify-site.sh` observed HTTP 200 over HTTPS for `/`, `/privacy/`, `/support/`, `/guide/`, `/licenses/`, `/accessibility/` and `/release/`, with the product name on every page, the support email on the privacy and support pages, no stale upstream branding and a viewport tag. The automation sandbox itself cannot reach github.io; every future deploy re-runs the same verification | `pages.yml` (`verify` job), `site-verify.yml`, `scripts/verify-site.sh` |
| Public privacy-policy URL | **LIVE**: https://vansyson1308.github.io/learning-french-with-tracy/privacy/ — HTTP 200 over HTTPS observed by the `verify` job of Pages run 34164579825 (job 101873083688), page carries the product name and the support email | `PRIVACY_FINAL.md` |
| Support contact | **SET** — `duymank250997@gmail.com` (owner-supplied 2026-09-08, provisional; rendered on the website support and privacy pages and in the store metadata drafts; GitHub Issues supplement it) | `release/support-contact.json` |
| Apple Developer Program (individual) | BLOCKED — owner enrollment and fee | `APPLE_ACCOUNT_SETUP.md` |
| Google Play developer account | BLOCKED — owner registration, fee, identity verification | `GOOGLE_PLAY_ACCOUNT_SETUP.md` |
| EAS project under the owner's account | **WAITING FOR OWNER** — `eas whoami` is "Not logged in" in the automation environment; two routes are written up in `ANDROID_RC2.md` (owner runs `eas login` + `eas init --account <username>` on their machine, or stores an `EXPO_TOKEN` repository secret for the dispatch-only `eas-build.yml`); no token in the repo | `PUBLISHING_RUNBOOK.md` D1 |
| Signing keys | BLOCKED — EAS-managed or owner-held; never created here | `PUBLISHING_RUNBOOK.md` D3–D5 |
| RC builds | RC1 (inherited identity, engineering candidate) recorded; RC2 (EAS route) never built — superseded; **RC3** (permanent identity, **local Windows build**, owner-held keystore) built from `94413f7` on 2026-10-14: unsigned release APK produced and verified, **signing + phone install pending the owner** (`plan/scripts/sign-apk-windows.cmd`); store-profile builds stay BLOCKED by the identity gate until the store accounts exist | `RC_HISTORY.md`, `ANDROID_RC3.md`, `ANDROID_SIGNING.md` |
| Android runtime smoke (emulator, GitHub runner) | **PASS** — run 34169308900: the release-configuration build of the current sources under `com.vansyson1308.learningfrenchwithtracy` (1.0.0, versionCode 1, targetSdk 36) installs, cold-launches, completes onboarding into French, opens lesson / vocabulary / placement / Today / licenses / privacy / goals by deep link, survives background/foreground, no crash, ANR or JS error (`ANDROID_RC2.md` §2b). Not a phone: microphone, speech, sound and TalkBack remain owner packets | `android-emulator-smoke.yml`, `ANDROID_RC2.md` |
| Device acceptance | NOT STARTED — needs the RC2 APK on a phone; owner packets ready | `DEVICE_ACCEPTANCE.md`, `ANDROID_DEVICE_ACCEPTANCE_PACKETS.md` |
| Accessibility device pass | NOT STARTED | `ACCESSIBILITY_FINAL.md` |
| Store listings, screenshots from the final RC | drafts ready; capture blocked on the RC | `STORE_METADATA_FINAL.md`, `SCREENSHOT_MANIFEST.md` |
| TestFlight / Play internal | BLOCKED on accounts + RC | `PUBLISHING_RUNBOOK.md` G |
| Play closed test (12 testers × 14 days) | NOT STARTED | `ANDROID_CLOSED_TEST_PLAN.md` |
| Submission | owner action after the final RC exit gate | `PUBLISHING_RUNBOOK.md` H |
| Public production release | OWNER ONLY | Part XV |

## Status lines

```
APP PRICE: FREE
ADS: NO
IAP: NO
SUBSCRIPTIONS: NO
AI TUTOR: DISABLED
OFFICIAL CEFR CERTIFICATION: NO
COURSE: CEFR-aligned A1 assessment available
PUBLIC PRIVACY POLICY: https://vansyson1308.github.io/learning-french-with-tracy/privacy/ (LIVE — HTTP 200 over HTTPS verified by Pages run 34164579825, job 101873083688, on 2026-09-07; policy 1.1 effective 2026-09-18)
SECURITY: REPOSITORY HARDENED (audit 2026-09-18, PR #27) — OWNER GITHUB SETTINGS PENDING (Issues + private reporting, main ruleset, Dependabot alerts, secret scanning, Actions permissions)
IOS: NOT READY (identity applied; no Apple account; no iOS build — outside the Android RC2 program)
ANDROID: NOT READY (identity applied and verified to prebuild; RC2 waits for the owner's EAS project — gate G1 in ANDROID_RC2.md; no Play account, not needed for RC2)
```

## Success state

**ENGINEERING COMPLETE** (on `main`; the Android RC2 program adds the permanent identity, the preview profile and the EAS build path);
DEVICE ACCEPTED, STORE READY, SUBMITTED and LIVE are not reached. Nothing
in this file claims otherwise.
