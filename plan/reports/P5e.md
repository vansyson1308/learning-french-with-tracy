# P5e — Lỗi thường gặp của bạn

Ngày 2026-12-22 · nhánh `phase-5/grammar-mistakes` · prompt `plan/prompts/P5e-mistake-driven-grammar.md`.

## Tóm tắt (tiếng Việt)

1. **Trả lời sai thì app gọi tên quy tắc**, nếu nhận ra chắc chắn. Tám ngôn ngữ, mỗi ngôn ngữ 9 hoặc 10 quy tắc mà người Việt mới học hay sai. Không chắc thì app im lặng.
2. **Sửa xong phải tự làm lại ngay.** Chạm vào một đáp án chỉ làm hiện quy tắc. Gõ hoặc xếp được câu đúng thì quy tắc mới coi như xong.
3. **Sai cùng một quy tắc ở hai câu khác nhau** thì quy tắc đó có thẻ ôn, sẵn sàng từ hôm sau. Mục Hôm nay đưa quy tắc mới vào từng cái một.
4. **Ôn trộn:** từ ba quy tắc đã ôn hai lần trở lên thì xen lẫn nhau, kèm một dòng nói vì sao thấy khó hơn.
5. **Không đổi điểm.** Quy tắc được tìm sau khi đã chấm. Bài kiểm tra, xếp lớp và đề thi không xem tới phần này.
6. **App không lưu câu người học viết**, chỉ lưu quy tắc nào và lúc nào.
7. **Đã sửa sau ba lượt đánh giá bằng AI** (115 góp ý ngôn ngữ, sáu lỗi máy). Lượt đọc lại thấy 15 chỗ sửa chưa đứng vững, nên các bộ dò được thu hẹp theo từng nhóm từ. Gần 27.000 câu đúng ghép từ vốn từ của khóa học giờ không câu nào bị gọi là sai.
8. **Chưa làm được:** chưa có người bản ngữ đọc các quy tắc; chưa chạy trên điện thoại hay máy ảo.

## Rules and what they were run on

"Right sentences" is every target-language sentence the course authors or accepts, in lessons, writing, checkpoints and exam sets. Each was compared with the other right sentences close enough for a detector to speak: 0 tags. "Tagged" counts tags on wrong answers made of the course's own wrong options and of swapped, missing and extra tiles; none of those answers is one the grader accepts.

| Language | Rules | Right sentences | Tagged |
|---|---|---|---|
| English | 10 | 4,240 | 143 |
| German | 10 | 4,936 | 196 |
| Spanish | 9 | 4,316 | 66 |
| Italian | 9 | 3,144 | 242 |
| French (from Vietnamese and from English) | 9 | 1,186 | 89 |
| Japanese | 9 | 4,050 | 118 |
| Chinese | 9 | 4,399 | 97 |
| Korean | 10 | 13,209 | 207 |
| Portuguese (Brazil), added with pt-vi | 10 | 10,885 | 141 |

A new language needs `content/<lang>/grammar/taxonomy.json` and nothing else. `content:validate` refuses a rule without a concept of the course, a detector that speaks between two right sentences, and an example whose mistake its own rule does not find.

## What changed

- **Detectors** (`src/lib/grammar/detect.ts`, `answers.ts`). A detector is a pair "wrong > right" with its surroundings, compared with every accepted answer of the task. It speaks only when the pair explains the whole difference. No model, no network.
- **After the verdict only** (`practice.ts`, `session/controller.ts`). An import test keeps the grammar modules out of grading, the session reducer, evidence, assessment, writing, speech and exams.
- **Storage** (`progress.ts`, persist v16). Rule id, times and a hash of the course's own sentence, at most ten a rule. Fixture `v15-before-grammar.json`, migration, backup invariant and round trip.
- **Cards** `<lang>:rule:<id>` | recognize. They change no word count, and a schedule fitted on words neither uses nor moves them.
- **Repair step** in the reducer: comes next, gives no evidence, no first result and no progress; after three wrong tries the session goes on and the rule stays open.
- **Review**: in Today when a rule is due, and from the new screen `src/app/rules.tsx`. The first sentence of a due rule is its review and comes without the rule's name.
- **Tiles** for Japanese, Chinese and Korean, made by the compiler from authored cuts. The shown mistake is one of the tiles where it is a wrong word or particle.

## Three reviews and what they changed

All three reviewers were AI agents, not native speakers. Findings: `P5e-findings-cjk.jsonl` (44) and `P5e-findings-eu.jsonl` (71). A decision for each: `P5e-decisions.jsonl`.

**Language, 115 findings: 113 fixed, 2 declined** (15 of the fixes did not hold; see the recheck below). Declined: `나가 몇 살이에요`, which is being fixed on another branch, and 我昨天不去, for which the reviewer asks for no change.

- **Examples.** Every "wrong" sentence that is right in some reading was replaced (テレビで見ます, 我工作在工厂, 他是高, 친구가 만나요, "Sono venti anni.", "Aquí tiene un hotel." and others).
- **Texts.** False universals are gone: 二 above ten, 吗 with a question word, "kein" before every noun, the German verb "always" second.
- **Detectors** stay silent for right sentences and for mistakes of another kind. 102 sentences from the reviews are regression tests.
- **A missing 很** was first declined, because the course has 今天热 as a right sentence. It is named after a pronoun now.
- **Right answers the courses refused:** "I very much like it." (en-vi), "Io ho vent'anni." (it-vi) and "Soy vietnamita.", "Yo soy vietnamita.", "Vengo de Vietnam." (es-vi) are accepted now. The other refusals came from the rules' own examples. Nothing had to change in fr-en.

**Machine findings, all six fixed.**

| Finding | Now |
|---|---|
| The rule could contradict the answer on screen | It is read from the shown answer first. If only another accepted answer explains it, that answer is shown with the rule. Leaving out one word at a time in all nine courses: 143 rules fit the shown answer, 94 bring their own, 0 do neither. A tile that is not on offer is never asked for |
| A second noted rule stayed open for good | Only the rule that is shown is noted |
| The guide promised a review the next day | Guide and limits say that Today takes up new rules one at a time. The load a day is unchanged |
| Today did not count rule sentences | Preview and summary count them |
| Damaged notes stopped the app or a backup | Each damaged note is dropped, at start and on import |
| hablé read as hablo, sei as six | A detector can name accents that silence it. `sei` counts as a number only after a verb such as ho |

## The recheck: neighbours of the reviewers' sentences

A fourth reader (AI) went through the fixes: 40 findings (19 P1, 21 P2), in `P5e-findings-recheck.jsonl`. In 15 cases the reviewer's sentence was silent and the one beside it was still called wrong. All 40 are fixed; decisions `recheck:1` to `recheck:40`, and the 15 older ones carry `supersededBy`.

- **Closed lists.** A detector no longer takes "any word". It takes listed nouns of one gender, listed verbs, places, people or times, mostly in a fixed frame. Where the surroundings cannot tell a right sentence from a mistake, the pair is gone (パンで食べます, 今天是冷, "Ich fahre in Berlin").
- **Neighbour test** (`scripts/__tests__/helpers-grammar-neighbours.ts`). Frames filled with the course's words, compared with each other and with every right sentence of the course, plus 157 pairs read one by one (15 to 23 a language; some of them are mistakes of another kind, such as 좋는 날씨예요).

| | en | de | es | it | fr | ja | ko | zh | all |
|---|---|---|---|---|---|---|---|---|---|
| Sentences | 2,417 | 3,492 | 2,705 | 2,541 | 1,411 | 4,970 | 3,288 | 6,072 | 26,896 |
| Called wrong before | 66 | 63 | 203 | 373 | 13 | 531 | 368 | 272 | 1,889 |
| Called wrong now | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

  Added with pt-vi: Portuguese, 4,844 sentences and 38 pairs, 0 called wrong. The three reviews and the recheck did not cover it. A fourth reader tried 351 right sentences: 98 were called wrong before the fixes, 15 after (`fixtures/pt-grammar-audit.txt`). Fifty of the 98 differed only by a comma, so in every language a comma or stop of the learner's own beside the difference now silences the rules.

  The frames and the lists have the same author, so 0 means "none that I thought of". Pairs more than two words apart are not compared.
- **Price.** Two to thirteen fewer tags a language on the course's own wrong answers (French: none), and the test's floors for de, ja, ko and zh went down by 5 to 15. Most of the lost tags were on answers that are right in some reading; a few are mistakes outside the lists, such as うちが帰りました.
- **Subject pronoun.** An answer accepted without it is now accepted with it, in every variant: 21 written answers and 6 spoken items of it-vi (io, noi), 5 written answers of es-vi (yo). The Italian list is `WITH_PRONOUN` in `it-review-apply.py`; Spanish has no generator and was edited in the course file.
- `release/PRIVACY_POLICY.md` was behind the policy in the app by one Vietnamese sentence after the last merge. Rendered again.

## Decisions that differ from the prompt

- **The learner's own sentence is not kept.** Review uses the course's examples. The wrong sentence shown during a repair lives in memory only.
- **`ruleFix` is a mark on existing typed and tile exercises**, not a new exercise type, so grading, input and accessibility stay those already tested.
- **The graders emit no `errorTags`.** Tags are computed beside them, so that no change to a rule can touch a verdict.
- **Speech, listening, dictation and translation into Vietnamese give no tags.** Speech recognition rewrites what was said, and a transcript is never kept.
- **After a tapped mistake in Japanese, Chinese and Korean** the learner builds an example of the same rule instead of the sentence itself, because those lessons have no tiles for it.

## Found on the way

- `shared-cards-fr-vi.test.ts` set the clock and never gave it back, which broke `trial-hooks.test.ts` when it ran later. Fixed.
- The Korean course accepts `나가 몇 살이에요?`, a wrongly generated form. It is being fixed on another branch.

## Gates

After the recheck, on `ae30ae2b` (later edits touch only `plan/reports/`): `scripts/cloud/gates.sh full` once, all nine gates pass (typecheck, lint, i18n, goldens, unit, integration, content, audio, identity). `gates.sh web` once: all five pass (export, no diagnostics, entry budget, browser smoke, user-guide walk). The browser runs do not open the rule screens; those are covered by the integration tests.

## Left for the owner

Thirty real wrong answers per language, if available, and a look at the rule box on a real phone with large text. Both optional.

## Blind measurement on unseen answers (22/12/2026)

A fresh agent (an AI, not a speaker) wrote 25 right sentences and 25 single mistakes per language for eight languages, without seeing the detectors' tests, and 111 more right sentences.

| | tagged |
|---|---|
| right sentences | 1 of 311 |
| mistakes, right rule | 139 of 200 |
| mistakes, wrong rule | 0 of 200 |
| mistakes, silent | 61 of 200 |

Portuguese, added with pt-vi, was not part of this measurement.

The one false alarm: "Me gustó el café." (I liked the coffee) was read as "gusto", because accents are folded. All five detectors of that rule are now silent on the past tense. The check of right neighbours could not see it: it folded accents before it compared. It now decides with the function the app uses. A sweep of about 31,700 accented verb forms in course sentences (es, it, de) found no other right sentence that is tagged.
