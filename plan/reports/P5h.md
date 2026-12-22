# P5h: cầu ngôn ngữ (Hán-Việt và từ giống nhau giữa các khoá)

Branch `phase-5/language-bridge`. Data in `content/bridge/`, written from the reviewed drafts by `bun scripts/bridge-import.ts` and checked by the compiler.

## What a learner gets
- **A guess before a word is taught.** At most five a session, in a sentence, with the Hán-Việt reading or the English word they have learned. A false friend appears only in a course sentence, and its wrong sense is always one of the choices. Not every sentence rules the wrong sense out ("Este es el último partido"): the answer after the guess does. Six false friends whose sentence is an idiom (armarse de valor, Das ist nicht der Rede wert …) are not asked. The guess is no evidence: it is not scored, not stored, and the word keeps its normal first review.
- **Sound rules, with their figure.** "Đúng 43 trên 45 chữ như vậy trong khoá này", computed from the course's own words, never written by hand, and shown with an exception where there is one. Only the Hán-Việt courses have them: 18 for Korean, 5 for Japanese, 5 for Chinese.
- **Words you nearly know.** The second course lists the words that share origin and meaning with words held in another language, and asks up to six. A word answered right at once gets its card; a wrong one stays new and is taught like any other.
- **Giữ ấm.** At most five due words of the other language, in a session of their own, never one that means what today's session teaches or taught (E17), also when the other course is learned through another language. A switch in the profile turns it off.

## Data
| Course | From | Words decided | Links | same | shifted | false friend |
|---|---|---|---|---|---|---|
| Korean | vi | 867 | 158 | 62 | 65 | 31 |
| Japanese | vi | 334 | 99 | 46 | 32 | 21 |
| Chinese | vi | 598 | 180 | 112 | 43 | 25 |
| German | en | 432 | 432 | 249 | 92 | 91 |
| Spanish | en | 193 | 193 | 104 | 31 | 58 |
| Italian | en | 186 | 186 | 124 | 12 | 50 |
| French | en | 48 | 48 | 26 | 4 | 18 |
| Portuguese | en | 260 | 260 | 130 | 47 | 83 |

1,296 links in the first seven courses, 1,548 with Portuguese (added later, see below). For Korean, Japanese and Chinese every word that has Han characters is decided, with a reason when it gets no link; the European files list only words with a link.

## Engine
- `scripts/lib/bridge.ts`, `bridge-rules.ts`: the compiler refuses a link without a reading, sense or note where one is due, and fails on a word with two or more Han characters that has neither a link nor an explicit `none`.
- `src/lib/bridge/`: `predict.ts` (the question), `near.ts`, `keep-warm.ts`, `other-courses.ts`. The other courses' cards are read from the learner store on the device; nothing is written there by reading, nothing leaves the device.
- The plan of a course without bridge data is byte for byte the plan it was: the guess draws from its own random stream.
- The Today tab now previews the plan the session really composes (`today-snapshot.ts`); the two used to be built twice.
- Migration v11 adds `keepWarm` (on by default), with a fixture and backup round trips.

## Review (D-10)
Two reviewers with a fresh context read every link, one for the Han-based courses and one for the European ones: 100 findings. An independent audit of a random sample then read 220 links: 2 with a P0 or P1 (0.9 %, limit 2 %), and 13 findings in all, all handled. Findings and decisions are in `content/bridge/_drafts/review/`. This is an AI-simulated review; no native speaker has read the links.

## Refuter
A reviewer with a fresh context: no P0, 3 P1, 9 P2, all fixed. The P1s: two Mandarin tone rules left out the syllables in -c, -ch, -p, -t without saying so (sắc → 4 is right in 67 of 75 characters without them, 79 of 113 with them: the rule now states the condition, and a test recounts it from the authored file); Giữ ấm offered the twin of a word right after it was taught; the bridge data was not in the source registry (now `original-language-bridge`, and the compiler refuses a bridge without a source). They also read all 294 false friends and most `same` and `shifted` links: one wrong reading (爱好 is ái hiếu) and one wrong trap (it turno), both fixed.

## Gates
`scripts/cloud/gates.sh full` (typecheck, lint, i18n, golden, unit, integration, content, audio, identity) and `web` (export, no-diagnostics, entry budget, browser smoke, guide walk) pass locally; the pull request lists the CI results. Not run: a device or a screen reader.

## Limits
- No wording says that the bridge makes learning faster: the evidence is mixed (`plan/research/EVIDENCE.md`). P5j may measure it.
- A warm review runs in the other course, because sessions, audio and cards belong to the active course. If the app is closed in the middle, it opens in that course.
- False friends whose English word our English course does not teach are kept in `content/bridge/_drafts/*.missing.jsonl` and not used.
- **The spelling rules between English and the European courses (-tion ↔ -ción) are not delivered.** At A1 no ending of Spanish, Italian or French reaches 8 cases with 75 % right, and the only German one could not be asked. The code for them is removed.
- The Portuguese links have had no second reader yet (below).

## Portuguese (added with P3d-pt)
`content/bridge/pt.json`, made as the other European files were: the author read all 1,038 words of the pt-vi lexicon (`_drafts/pt.input.tsv`; Portugal's 11 regional forms are left out, because they are never a new word) against the 868 words of the English course. Each link was decided from the meaning and the sentence taught in the course, not from a similarity score. `bun scripts/bridge-import.ts pt` writes the file from `_drafts/pt.jsonl`.
- 260 links: 130 same, 47 shifted, 83 false friends. An independent AI reading of the first 252 found 3 wrong (1.2 %) and 12 smaller points; two were dropped, ten missing links added. Among them: *puxar* / push, *parente* / parent, *livraria* / library, *time* / time, *lanche* / lunch, *chefe* / chef, *carta* / card, *no* / no. *Pasta*, *pretender* and *assistir* are not taught, so they have no link.
- The notes give the Brazilian word for the wrong sense (*đẩy (push) là empurrar*).
- 36 more words resemble an English word that our English course does not teach (*advogado* / avocado, *legal* / legal). They are in `_drafts/pt.missing.jsonl` and not used.
- Left out on purpose: *parar* / park (in "O ônibus para na praça" the wrong guess would nearly fit), and pairs that would hide a true relative (*toalha* / toilet, when the relative is towel).
- `near` now also joins Portuguese with German, Spanish, French and Italian through the same English word: 130 Portuguese words.
- No sound or spelling rules, as for the other European courses.
- Not reviewed: no fresh reader and no independent audit yet. The 0.9 % above does not cover these links.
