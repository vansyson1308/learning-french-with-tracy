# P3d(pt): pt-vi (Brazilian Portuguese for Vietnamese speakers) and an A1 practice

Branch `phase-4/pt-merge`. Generators under `content/pt/_drafts/_generators/`; the working plan is `plan/authoring/pt-plan.md`, the variety rule `content/pt/VARIETY.md`.

## Content
- **Lexicon:** 1,049 lexemes with a Vietnamese gloss, gender, plural and an example. 11 are Portugal's words, shown and accepted, not taught.
- **Course:** 27 units, 108 lessons, 1,308 exercises, 20 concept cards. All 864 A1 lexemes are taught and met at least twice.
- **Reception and production:** 29 readings, 288 clips, 56 speech items, 37 writing tasks, 22 conversations, 41 stories (619 sentences).
- **Assessment:** 7 checkpoints in two forms, a 4-stage placement test (25 items).
- **A1 practice:** `pt.exam.a1_brasil`, two forms of 25 items. It borrows the structure of ACESSO and says first that ACESSO is held in European Portuguese and publishes no sample paper.
- **Grammar mistakes (P5e):** ten rules. **English bridge (P5h):** 260 words. **Your own texts (P5c):** the reader knows Portuguese spelling. **Ear lab (P5g):** none, for lack of allowlisted voices.

## Learner data
Progress v18 moves the word counters of the old `pt-en` pack to the pt registry (`migrations-v18.test.ts`), with an old backup as fixture.

## Review (D-10), all by AI
`content/pt/REVIEW-AI.md` has the record: nine rounds, 655 findings (135 P0, 232 P1), 638 fixed, 13 in part, 4 declined.
- **Independent audit:** 3 of 268 sampled lines with a P0 or P1, 1.1 % (limit 2 %): passed. Of 30 earlier fixes 4 failed, so all 294 were done again and reread: 1.8 % by record.
- **Grammar rules:** an auditor tried 351 right sentences; 98 were called wrong before the fixes, 15 rare ones after.
- **Regression:** about 7,000 right and wrong answers run through the real graders in the tests. LanguageTool: 0 failing.

The course stays beta until the owner ticks `ai-review:pt-vi`. No native speaker has read it.

## Audio
See the section below; two Kokoro voices, never heard by a person.

## Open
- Not tried on a phone: the pt-BR recogniser, the system voice for the stories without bundled audio, typing with ã and ç.
- The last corrections of the review had no second reader.
