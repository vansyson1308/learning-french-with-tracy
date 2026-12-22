# P5h — Cầu ngôn ngữ (one bridge for all courses)

Read `plan/11-BREAKTHROUGHS.md` §2, `plan/research/EVIDENCE.md` E11–E18, `src/lib/languages/hanviet.ts`, `content/hanviet/`, `scripts/lib/hanviet*.ts`, `src/lib/learning/{daily-words,today,distractors}.ts`. Branch `phase-5/language-bridge`. Starts after ko-vi is merged.

## Tasks
1. **Data.** Extend `content/hanviet/` so that every ja, zh and ko lexeme with two or more Han characters has a reviewed entry or an explicit `none`: reading, characters, meaning match `same | shifted | false`, part-of-speech match, one-line Vietnamese note when not `same`. On `main` today: zh 193 of 598, ja at most 144 of 333 (counted 2026-12-22; recount first). Second file `content/bridge/latin.json`: en → fr, de, es, it, pt cognates among course lexemes, same fields. No link from string similarity alone: a reviewer confirms meaning.
2. **Rules, computed, not remembered.** A script derives sound and spelling correspondences from the confirmed links (Hán-Việt ↔ on'yomi, Sino-Korean, pinyin; -tion ↔ -ción, -zione, -ção …) and writes for each its hit count, miss count and every exception. A rule is shown only with ≥ 8 examples and ≥ 75 % reliability, always with its real figure ("đúng 11 trên 14 từ trong khoá") and an exception. Hold out 20 % of the examples for the check in task 3.
3. **Exercise `predict`.** Before a bridged word is taught: the word in a sentence with its Hán-Việt syllables, "Bạn đoán nghĩa là gì?", choices, then the answer. A right guess is **not** a learned word: the word still gets its normal first review. False friends only ever appear in a sentence, and the wrong Vietnamese sense is always one of the choices. Rules are practised on unseen words, never as a page to read (E12, E13).
4. **Opening a second course.** One screen: "N từ bạn gần như đã biết", computed from links to words the learner really holds in FSRS, then a short check of a sample. No credit without an answer.
5. **Giữ ấm.** With two active courses, Today keeps up to 5 due reviews of the other language; the same meaning never comes up in both languages in one session (E17). The learner can turn it off.
6. **Tests.** Fixtures for each match type; no `false` link without context; rule figures equal a fresh recount; fr-en byte-identical; goldens; no wording that promises faster learning.

## Definition of Done
Coverage lint at 0 missing for ja, zh, ko; D-10 review with an independent audit ≤ 2 % P0+P1 on links; a flow test on two courses; docs; report `plan/reports/P5h.md`; every check green.
