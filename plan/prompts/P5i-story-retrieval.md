# P5i — Truyện là ôn tập (retrieval inside stories)

Read `plan/11-BREAKTHROUGHS.md` §3, `plan/research/EVIDENCE.md` E19–E24, `src/lib/stories/*`, `src/lib/learning/{evidence,evidence-gate,review-log,today}.ts`, `src/app/story/[id].tsx`. Branch `phase-5/story-retrieval`. After P5a.

## Tasks
1. **Typed encounters.** A small local log, separate from `reviewLog`: `passive-read`, `passive-listen`, `gloss-tap`, `in-text-answer`, with lexeme, story, sentence and time. Capped, included in backup, numbered migration. Only `in-text-answer` may become review evidence, through the existing evidence gate (one mutation per card per session). A test proves the other three can never reach the scheduler.
2. **The prompt.** Recall in a story is only as good as a rich context, and worse when it fails (E20), so ask **only** when success is likely: the word's `recognize` card is due and its predicted recall is ≥ 0.7. A weaker due word gets its gloss shown instead, and stays due. Then pause after the sentence: the word is highlighted, "Từ này nghĩa là gì?", an answer, then feedback and the sentence again. At most one per 8 sentences and 5 per story, never on the first reading of a story marked as too hard, one tap to switch off. No prompt interrupts audio in the middle of a sentence.
3. **Choice of story.** `rankStories` prefers, among stories at the right level, the one with the most due words. A tapped gloss on a mature card raises that word's priority in Today; it is not graded as a failure.
4. **Other sentences.** While a word is new, keep the sentence it was learned with. Once its card is stable (≥ 21 days), show a sentence it was not shown with last time, when one exists (E24).
5. **Confusions.** When the log shows the same wrong word chosen for a target twice, and the two words look alike, offer one contrast exercise with both side by side (E23).

## Definition of Done
Scheduler goldens unchanged for a learner who opens no story; gate tests; a story flow on both API levels with and without audio; reading time per story not above 1.3 × today's in the scripted flow; docs; report `plan/reports/P5i.md`; every check green.
