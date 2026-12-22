# P5k — DELF A1 track for the French course

Added 2026-12-22: `scripts/v1-acceptance.ts` showed that French is the only course without an exam track, although the definition of v1.0 (`00-MASTER-PROMPT-v2.md`, item 1) names DELF. Branch `phase-5/fr-delf`.

Read `CLAUDE.md`, `content/de/exam/{goethe-a1.json,FORMAT-SOURCES.md}`, `content/it/exam/`, `scripts/lib/exam.ts`, `scripts/lib/exam-bank.ts`, `src/lib/exam/`, `plan/prompts/P-ai-review.md`, `content/fr/VARIETY.md` if there is one.

## Rules
- The **format** comes from the official pages of France Éducation international (DELF tout public A1): parts, times, points, pass mark, number of exercises. Every number gets its URL and the day it was read in `content/fr/exam/FORMAT-SOURCES.md`. What the page does not say is marked as our choice. Real exam items are never copied or paraphrased.
- `fr-en` output does not change except by what is purely added; `fr:w:*` ids are frozen; the French goldens pass.
- "Ước tính", never "sẽ đỗ". The writing and speaking parts say what the app can check and what it cannot.
- French vocabulary in the course is small (126 course words). Items may use words beyond it only if the exam's level needs them, with a gloss after answering. Count and report them.

## Tasks
1. Format sources; then the track: compréhension de l'oral, compréhension des écrits, production écrite, production orale, with at least two mock forms and the practice bank of the other tracks (same counts or more than Goethe A1).
2. Vietnamese texts first, English where the schema asks for it.
3. Audio: the listening items through the audio workflow with the French voices of the registry. No device voice for scored listening.
4. Review: two answer passes and one language pass by `native-reviewer`, an audit of a random 10 % (bar: 2 % P0+P1), findings and decisions kept as the other courses keep them.
5. Tests, goldens (additions only), user guides, `KNOWN_LIMITATIONS.md`, `plan/reports/P5k.md`.

## Definition of Done
`bun scripts/v1-acceptance.ts` shows the track for `fr-vi` with recorded sources; the mock runs in the web walk; every gate green.
