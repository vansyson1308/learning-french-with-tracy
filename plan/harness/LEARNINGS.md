# Learnings — what a fresh context must not rediscover

One line each, newest first, at most 120 lines. The `dream` skill merges duplicates and removes what a hook, a test or a script now enforces.

- 2026-12-22 · CI pins Bun 1.3.11; its zlib packs a repeated line twice as well as 1.4.5, and a test that was green here failed there (#74). `gates.sh full` runs the unit tests on that version when `LFT_BUN` names it, and says so when it does not. Test data for size limits must not be one repeated line.
- 2026-12-22 · Tests: Bun differs between this machine and CI (1.4.5 here, 1.3.11 there). A test that fails only on CI: fetch the CI version with `npm pack @oven/bun-linux-x64@<version>` and run it with that.
- 2026-12-22 · Trials: the two ways must be asked under the same conditions. One way was asked later and after more reviews, and "won" by 2–3 points with no real difference. Compare delay and number of reviews of both groups before reading a result.
- 2026-12-22 · Screens: new information above a main button can push it off the first screen; the emulator walk found it. Put the action first, the chart below.
- 2026-12-22 · German: the capital letter is information. Lower-casing before a lookup turned "macht" into die Macht 14 times.
- 2026-12-22 · Honesty: a rule computed from data can still mislead when the code drops cases first. "sắc → tone 4, 67 of 75" had silently left out 38 characters. A figure shown to a learner needs a recount from the raw file in a test.
- 2026-12-22 · Runtime: "today's words" are the plan AND what was answered today; a composed plan forgets words once they are done. The same trap waits in every feature that reads the plan.
- 2026-12-22 · Runtime: the tabs stay mounted for days, so a `useState(() => Date.now())` is yesterday. Read the time again on focus.
- 2026-12-22 · Fitting: tune-to-the-learner code needs a simulation of a learner who guesses, of one who is always right, and of pure luck. The first P5a fit was adopted by luck in 15 of 30 runs and gave gaps of a year.
- 2026-12-22 · CI: every push to every branch runs CI, and runs queue behind each other for the whole account. With several branches in work, push the ones that wait for review in one go, not after each small commit.
- 2026-12-22 · Simulation: test an idea with the app's own scheduler settings and look at the whole curve, not the target day. A "40–67 % saving" was cramming under settings the app does not use.
- 2026-12-22 · Stories: links from story words to lexemes follow the spelling. Harmless for a tap, wrong for a question or an example: use `src/lib/stories/sense.ts` (P5i).
- 2026-12-22 · Content: a guide text that promises behaviour ("nhờ nói lại không bị trừ điểm") is a specification. Run it.
- 2026-12-22 · Review: fixes are the weakest part of a reviewed course. The untouched lines of ko had 0.25 % P0+P1, a sample of the fixes had 10 %. Reread every fix, not a sample, and once more after the last batch.
- 2026-12-22 · Review: when a finding names one sentence, look for the engine rule behind it. Six causes in the shared rules explained most of 38 findings; fixing them in the lists would have left the same hole in the next task.
- 2026-12-22 · Speed: grading one spoken answer normalized every authored form again (35 ms on this machine, more on a phone). `authoredNormalizer` keeps those results; what the learner said is never kept.
- 2026-12-22 · Review: after 330 fixes the second answer pass of ko still found 92 P0, and a check of 705 logged decisions found 13 only partly carried out. "Accepted" in a decision log is not "done": check decisions against the promoted content before the audit.
- 2026-12-22 · Review: hand-written answer lists do not scale to a free word order. Write rules that generate renderings, cap what the rules add per item, and sample the lists: a rule fed itself once ("가 줘 줘 주세요").
- 2026-12-22 · Review: every widening needs a wrong answer that must still fail. Review answers live in `review/answers/*.jsonl` and are graded by the real engines in CI.
- 2026-12-22 · Scoring: a rule that removes items from a score needs a floor. With skipped listening left out, 1 right answer of 30 scored a full section until the refuter tried it; `MIN_ADMINISTERED_SHARE` now holds it.
- 2026-12-22 · Research: a search report can say more than the paper. Two of 24 rows were too strong until the abstract was read (in-story recall, spacing of related words). Read at least the abstract before a claim shapes a feature.
- 2026-12-22 · Git: the cloud clone tracks one branch, so `origin/<branch>` can be stale or missing after a push. Trust `git ls-remote`, or fetch with an explicit refspec.
- 2026-12-22 · Cloud: a failed `expo export` leaves `dist/` empty; the browser test then fails on `onboarding-course-fr-en`, which looks like an app bug and is not.
- 2026-12-22 · Git: `.claude/` was ignored until D-17, so nothing placed there reached a cloud session. New shared files under `.claude/` need `git check-ignore -v <file>` once.
- 2026-11-05 · CI: `switchCourse` in the device flows can miss a course card below the fold (API 34 lessons). Opening the course by deep link is still to do; see `plan/reports/flakes.md`.
- 2026-11-05 · Review: the first answer pass on zh-vi missed enough that a second full pass was needed (18 P0). Plan two answer passes for every course.
- 2026-11-05 · Review agents append findings per unit. A pass kept only in memory was lost once.
- 2026-11-03 · Scale: the engine holds at 12,000 words and 300 units after nine fixes (`plan/10-LADDER-A1-C2.md` §8). Watch for O(n²) and `localeCompare` on Han, kana and Hangul.
- 2026-10-28 · Bot commits get no checks by themselves: `bot-commit.sh` dispatches them; push a commit of your own after a bot commit on a feature branch.
- 2026-12-22: a test that normalises before it compares cannot see what the normalising destroys (gustó = gusto). The check must decide with the function the app calls, not with a faster copy of a part of it.
- 2026-12-22: gates.sh has no LanguageTool step, so a new accepted answer can turn only CI red. After a change to es, de, it, pt or fr text: unzip the pinned LanguageTool in the scratchpad, start its server on 8081 and run `bun scripts/languagetool.ts --course <id> --server http://localhost:8081`.
- 2026-12-22: read the bot review threads before `merge`: five of seven P2 findings on PRs #69–#74 were real and had gone unanswered.
- 2026-12-22: probe every graded turn with "yes" plus a refusal, a bare yes and a bare no, in every language. 26 checkpoint turns took "はい、食べません" for an acceptance, and no reviewer of a single language had tried it.
- 2026-12-22: Parler adds words of its own, stops half way or cannot read digits, with a normal speaking rate for the whole clip: 3 of 72 new French clips, and all 35 German clips with a number had shipped like that. `qa` now fails a new Parler clip that is off its script (`offScript`), `reuse_run` makes those again, and German numbers reach the voice as words (`scripts/lib/spoken.ts`). A mean word error rate hides this: read the recogniser's text of every new clip once by eye.
