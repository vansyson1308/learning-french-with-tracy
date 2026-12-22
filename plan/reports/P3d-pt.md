# P3d(pt): pt-vi (Brazilian Portuguese for Vietnamese speakers) and an A1 practice

Branch `phase-4/pt-merge`. Generators under `content/pt/_drafts/_generators/`; the working plan is `plan/authoring/pt-plan.md`, the variety rule `content/pt/VARIETY.md`.

## Content
- **Lexicon:** 1,049 lexemes with a Vietnamese gloss, gender, plural and an example. 11 are Portugal's words, shown and accepted, not taught.
- **Course:** 27 units, 108 lessons, 1,308 exercises, 20 concept cards. All 864 A1 lexemes are taught and met at least twice.
- **Reception and production:** 29 readings, 289 clips, 56 speech items, 37 writing tasks, 22 conversations, 41 stories (619 sentences).
- **Assessment:** 7 checkpoints in two forms, a 4-stage placement test (25 items).
- **A1 practice:** `pt.exam.a1_brasil`, two forms of 25 items. It borrows the structure of ACESSO and says first that ACESSO is held in European Portuguese and publishes no sample paper.
- **Grammar mistakes (P5e):** ten rules. **English bridge (P5h):** 260 words. **Your own texts (P5c):** the reader knows Portuguese spelling. **Ear lab (P5g):** none, for lack of allowlisted voices.

## Learner data
Progress v18 moves the word counters of the old `pt-en` pack to the pt registry (`migrations-v18.test.ts`), with an old backup as fixture.

## Review (D-10), all by AI
`content/pt/REVIEW-AI.md` has the record: nine rounds, 655 findings (135 P0, 232 P1), 638 fixed, 13 in part, 4 declined.
- **Independent audit:** 3 of 268 sampled lines with a P0 or P1, 1.1 % (limit 2 %): passed. Of 30 earlier fixes 4 failed, so all 294 were done again and reread: 1.8 % by record (5 of 284), but 3.1 % by item (9 of 294), above the limit. Those were corrected too.
- **Grammar rules:** an auditor tried 351 right sentences; 98 were called wrong before the fixes, 15 rare ones after.
- **Regression:** about 7,000 right and wrong answers run through the real graders in the tests. LanguageTool: 0 failing.

The course stays beta until the owner ticks `ai-review:pt-vi`. No native speaker has read it.

## Audio
Run 51139818292: 2,972 clips, 2,103 files, 7.8 MB, two Kokoro voices (Alex for words and lessons, Alex and Dora in dialogues). 0 technical failures. No person has heard them.
- **Opus on every layer**, like Japanese and Chinese: with MP3 the language came to 13.9 MB, over the cap of 12 (`release/ASSET_DELIVERY.md`).
- **Letters that only Vietnamese has** were spelled out: "phở" was heard as "letra um EDF". `scripts/lib/spoken.ts` gives the voice "fâ", "Huê", "Têt"; the screen keeps the Vietnamese spelling. A plan with such letters now stops for every language.
- **Applied by hand:** the run made and checked the clips, but its commit gate refused, as its branch lacked the German half of `spoken.ts`. The clips of its artifact were applied here with `scripts/audio.ts apply`.
- **Still heard differently** in a few short clips: an extra "s" at the end ("Quem é ele?" as "eles"), "o e-mail".

## German voices, repaired in the same pull request
The Parler voices of German cannot read digits or quotation marks. All 35 clips with a number had shipped as made-up words, and 8 of 11 with a quotation. Numbers now reach the voice as words, the marks are left out, and a clip that adds or loses words fails the run (`offScript`). Words and short phrases the recogniser did not understand were made again (runs 51099281017, 51134032406, 51160615610): 807 of 853 are now heard as written, 654 before.

## Open
- Not tried on a phone: the pt-BR recogniser, the system voice for the stories without bundled audio, typing with ã and ç.
- The last corrections of the review had no second reader.
