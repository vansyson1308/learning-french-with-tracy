# Learnings — what a fresh context must not rediscover

One line each, newest first, at most 120 lines. The `dream` skill merges duplicates and removes what a hook, a test or a script now enforces.

- 2026-12-22 · Research: a search report can say more than the paper. Two of 24 rows were too strong until the abstract was read (in-story recall, spacing of related words). Read at least the abstract before a claim shapes a feature.
- 2026-12-22 · Git: the cloud clone tracks one branch, so `origin/<branch>` can be stale or missing after a push. Trust `git ls-remote`, or fetch with an explicit refspec.
- 2026-12-22 · Cloud: a failed `expo export` leaves `dist/` empty; the browser test then fails on `onboarding-course-fr-en`, which looks like an app bug and is not.
- 2026-12-22 · Git: `.claude/` was ignored until D-17, so nothing placed there reached a cloud session. New shared files under `.claude/` need `git check-ignore -v <file>` once.
- 2026-11-05 · CI: `switchCourse` in the device flows can miss a course card below the fold (API 34 lessons). Opening the course by deep link is still to do; see `plan/reports/flakes.md`.
- 2026-11-05 · Review: the first answer pass on zh-vi missed enough that a second full pass was needed (18 P0). Plan two answer passes for every course.
- 2026-11-05 · Review agents append findings per unit. A pass kept only in memory was lost once.
- 2026-11-03 · Scale: the engine holds at 12,000 words and 300 units after nine fixes (`plan/10-LADDER-A1-C2.md` §8). Watch for O(n²) and `localeCompare` on Han, kana and Hangul.
- 2026-10-28 · Bot commits get no checks by themselves: `bot-commit.sh` dispatches them; push a commit of your own after a bot commit on a feature branch.
