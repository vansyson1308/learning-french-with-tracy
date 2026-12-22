# lexicon — step report (pt-vi)

Written by hand: this step has no `author.ts ingest`; `_generators/pt-lex.py` builds the staged files from `core-0…6.txt`, `core-a2.txt` and `core-pt.txt` and stops on any contradiction with `content/pt/lexicon/derived/`.

- **1,031 lexemes**: A1 864, A2-1 156, forms of Portugal 11 (accepted answers and notes, in no syllabus). Every one has a Vietnamese and an English gloss and one original example with both translations.
- **518 nouns**: all with article and gender in `lexemes.json` and a plural in `noun-plurals.json`.
- **Evidence.** 723 lexemes match a pool lemma of the same part of speech (kaikki reference, frequency, IPA). **308 do not** and rest on the author alone. The gender of 365 nouns is confirmed by Wiktionary; the other 153 are not in the pool or are among the 12 exceptions named in the staged `content/pt/lexicon/REVIEW.md`. A Brazilian reader should start with those.
- **`pt:w:*` ids and pt-en progress.** All 56 words of pt-en are lexemes under the pack's own surface and gloss, so no stored key is orphaned and `legacySurfaces` is not needed. The re-key at promote time is described in `plan/authoring/pt-plan.md`, "Migration".
- **LanguageTool 6.6 (pt-BR), 2026-12-22**, on every example, concept example and guidebook phrase: one real finding, fixed (*responde à mensagem*). The rest are Vietnamese place names, lower-case fragments and two false alarms (*visita a avó*, *Um abraço*). No `languagetool-allow.json` exists yet; the lessons step needs one.

Validator: 0 lexicon errors in `bun scripts/course-draft.ts validate --target pt`. *economizar* has no conjugation table in the derived data, so its examples are not checked against one.
