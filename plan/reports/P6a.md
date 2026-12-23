# P6a and the v1.0 candidate

Branch `phase-6/v1-acceptance`, version 1.0.0, build 4. The results are in `release/V1_ACCEPTANCE.md`; this page says what was done for the store and what waits.

## Done
- **Identity:** unchanged, `release:identity` passes. A change of name is prepared by `scripts/apply-identity.ts migrate`.
- **Listing:** `release/PLAY_STORE_LISTING_V1.md`, Vietnamese and English. A test holds Google's limits, the list of courses and the claims policy.
- **Pictures:** eight in each language from the emulator, and two feature graphics (`store/android/README.md`).
- **Policy:** "no data collected"; the policy, the inventory and the permissions agree with the app. Target API 36.
- **Closed test:** a 14-day plan, a guide for testers in Vietnamese, and a correction form for all nine courses.
- **Build:** an unsigned Play bundle from `android-play-aab.yml`; the owner signs it (`release/PLAY_SIGNING.md`).
- **Guides, website, README:** describe the nine courses. They still described the French-only app.

## Review
A fresh reviewer (AI) compared the papers with the code: 12 findings, five of them P1. The worst: the exam condition was counted as met although two formats are unchecked; 254 of 390 stories use the phone's voice and only Korean was named. All corrected or written as open.

A second reader found that the Licenses screen left out the Korean recordings (CC BY) and still named Piper; a test now holds the screen to the sources that ship.

The emulator run of the pull request found a crash: `expo-speech` read its voice engine before it was stored when Android answered early. Its newest version has the same gap. The installed one is patched (`patches/`), built from source and guarded by a test.

## Owner
- The name (D-3), the Play account, the signature, the testers.
- The walk on a phone (16 steps in `V1_ACCEPTANCE.md`).
- Accepting the AI review of each course, which removes its beta label.
- Two exam formats to compare with the official text: QĐ 1481 (signed copy) and the TOPIK guide.
