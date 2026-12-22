# P4e: ko-vi (Korean for Vietnamese speakers) and the TOPIK I track

Branch `phase-4/ko-vi`. Deterministic generators under `content/ko/_drafts/_generators/`; `ko-pipeline.sh` gives the same bytes on a second run. The working plan is `plan/authoring/ko-plan.md`.

## Content
- **Lexicon:** 995 lexemes with a Vietnamese gloss, a romanization by the project's rules and an example sentence. 231 Hán-Việt entries.
- **Course:** 27 units, 108 lessons, 976 exercises, 31 concept cards, a Hangul primer with a checkpoint.
- **Reception and production:** readings, 276 clips (120 of the course, the rest for the exam and the scenarios) read by the phone's own Korean voice, 54 speech items, 40 writing tasks (6 forms), 20 scenarios about work and life in Korea, 45 graded stories (1,361 sentences, 135 questions).
- **Assessment:** 7 checkpoints (152 items), a 4-stage placement test (22 items), TOPIK I in 2 forms (140 items, `formatFidelity: partial`).
- **Context coverage:** 690 of 783 (88.1 %), 24 words above level only.
- **Claim gate:** ko A1 is claimable as an aligned estimate. Defaults are unchanged (vi → en-vi, en → fr-en).

## Engine work
- **Listening without a voice, every course (QC 2026-12-22 §1.1):** a listening item the phone cannot play leaves the score, and the result says how many were skipped and why. With none answered, nothing is said about listening or a whole level.
- **Exam points need evidence, every course:** a section gives points only when at least half of a form's items were put to the learner. Before this fix one right answer out of 30, with the rest skipped, scored the whole listening section. The refuter found it.
- **Placement, every course:** "I don't know" on a listening item is no longer reported as a phone that could not play the audio.
- **The speaker never reads the answer out before it is given**, every course.
- **Story questions** draw their options in a new order at each reading, every course.
- **Korean grading** (`src/lib/languages/ko.ts`): one fold for typed answers whatever the spacing; numbers up to 99,999,999; phone numbers, clock times and dates; more negations; a form field compared as a whole; 안 negates only as a word of its own (응에안 switched the check off); an answer that opens with "no" does not pass where "yes" is meant; +82 numbers; a sentence about somebody else fills no slot of a question about oneself.
- **Progress v10** re-keys the ko and zh counters. The prompt asked to extend v8; v8 has already run on phones, so a new step was needed.
- **Course picker:** `courses?show=<id>` brings a card into view, and the device flows use it (flakes of 2026-11-05).

## Audio
ko-vi bundles none (D-11, QC 2026-11-05 §2). Listening is graded through the phone's Korean voice, or skipped with an install hint. Google Cloud TTS stays off (B2). P5g looks at human recordings (Zeroth-Korean) first.

## Review (D-10)
`content/ko/REVIEW-AI.md` has the full record.
- **Answer pass 1:** 221 P0, 62 P1, 47 P2.
- **Language pass:** 12 P0, 119 P1, 150 P2.
- **Answer pass 2, in full:** 92 P0, 13 P1, 11 P2.
- **Decisions checked against the content:** 13 of 705 had been carried out only in part; all are fixed.
- **Independent audit:** 395 lines no pass had named, 1 with a P1, 0.25 % (limit 2 %): passed. Of 30 sampled fixes 3 still held a P0 or P1 (10 %), so two fresh reviewers reread all 504 other fixes: 30 P0, 19 P1, 8 P2. A third fresh reader tried those corrections: 2 P0, 21 P1, 8 P2. All settled. A fourth is trying the next ones. The very last corrections had no further reader; the reviewers' examples hold them in CI. Every round still found right answers the app refused, so some will remain after release.
- **Regression:** 5,290 right and wrong answers are graded by the real engines in CI.

This is an AI-simulated review. The profile stays `betaUntilReviewed` until the owner ticks `ai-review:ko-vi`.

## Gates
`gates.sh full` on 2a8fe2ad and `gates.sh web` on 24bcd4f8, both all green: typecheck, lint, i18n, goldens, unit tests, integration tests, content drift, audio baseline, release identity; web export, no diagnostics, entry budget, browser smoke, user-guide walk.

## Open
- Not seen on a phone: the Korean voice (digits before 번 and 호선, two speakers read by one voice), the ko-KR recogniser, a Hangul keyboard with typed answers.
- Small particle slips pass in writing; in speech a right phrase followed by a denial of something else can pass.
- Hán-Việt false-friend notes are in the data but not on the screen: P5h.
- Two lexemes (훈련 and the 이 of "tooth") are linked as function words; 새 "new" opens "con chim".

## Owner (`plan/OWNER-FINAL-CHECKLIST.md`)
- Read `content/ko/REVIEW-AI.md` and tick `ai-review:ko-vi`.
- Listen to the course on a phone with a Korean voice.
- Open the TOPIK guide page in a browser and compare it with `content/ko/exam/FORMAT-SOURCES.md`.
