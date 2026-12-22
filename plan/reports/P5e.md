# P5e — Lỗi thường gặp của bạn

Ngày 2026-12-22 · nhánh `phase-5/grammar-mistakes` · prompt `plan/prompts/P5e-mistake-driven-grammar.md`.

## Tóm tắt (tiếng Việt)

1. **Trả lời sai thì app gọi tên quy tắc**, nếu nhận ra chắc chắn. Tám ngôn ngữ, mỗi ngôn ngữ 9 hoặc 10 quy tắc mà người Việt mới học hay sai. Không chắc thì app im lặng.
2. **Sửa xong phải tự làm lại ngay.** Chạm vào một đáp án chỉ làm hiện quy tắc. Gõ hoặc xếp được câu đúng thì quy tắc mới coi như xong.
3. **Sai cùng một quy tắc ở hai câu khác nhau** thì quy tắc đó có thẻ ôn, sẵn sàng từ hôm sau. Mục Hôm nay đưa quy tắc mới vào từng cái một.
4. **Ôn trộn:** từ ba quy tắc đã ôn hai lần trở lên thì xen lẫn nhau, kèm một dòng nói vì sao thấy khó hơn.
5. **Không đổi điểm.** Quy tắc được tìm sau khi đã chấm. Bài kiểm tra, xếp lớp và đề thi không xem tới phần này.
6. **App không lưu câu người học viết**, chỉ lưu quy tắc nào và lúc nào.
7. **Đã sửa sau ba lượt đánh giá bằng AI:** 113 trong 115 góp ý ngôn ngữ và cả sáu lỗi máy.
8. **Chưa làm được:** chưa có người bản ngữ đọc các quy tắc; chưa chạy trên điện thoại hay máy ảo.

## Rules and what they were run on

"Right sentences" is every target-language sentence the course authors or accepts, in lessons, writing, checkpoints and exam sets. Each was compared with the other right sentences close enough for a detector to speak: 0 tags. "Tagged" counts tags on wrong answers made of the course's own wrong options and of swapped, missing and extra tiles; none of those answers is one the grader accepts.

| Language | Rules | Right sentences | Tagged |
|---|---|---|---|
| English | 10 | 4,240 | 148 |
| German | 10 | 4,936 | 206 |
| Spanish | 9 | 4,307 | 68 |
| Italian | 9 | 3,102 | 249 |
| French (from Vietnamese and from English) | 9 | 1,186 | 89 |
| Japanese | 9 | 4,050 | 131 |
| Chinese | 9 | 4,399 | 104 |
| Korean | 10 | 13,223 | 220 |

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

**Language, 115 findings: 113 fixed, 2 declined.** Declined: `나가 몇 살이에요`, which is being fixed on another branch, and 我昨天不去, for which the reviewer asks for no change.

- **Examples.** Every "wrong" sentence that is right in some reading was replaced (テレビで見ます, 我工作在工厂, 他是高, 친구가 만나요, "Sono venti anni.", "Aquí tiene un hotel." and others).
- **Texts.** False universals are gone: 二 above ten, 吗 with a question word, "kein" before every noun, the German verb "always" second.
- **Detectors** stay silent for right sentences and for mistakes of another kind. 102 sentences from the reviews are regression tests.
- **Not taken over whole:** a detector for a missing 很. The course has 今天热 as a right sentence.
- **Right answers the courses refused:** "I very much like it." (en-vi), "Io ho vent'anni." (it-vi) and "Soy vietnamita.", "Yo soy vietnamita.", "Vengo de Vietnam." (es-vi) are accepted now. The other refusals came from the rules' own examples. Nothing had to change in fr-en.

**Machine findings, all six fixed.**

| Finding | Now |
|---|---|
| The rule could contradict the answer on screen | It is read from the shown answer first. If only another accepted answer explains it, that answer is shown with the rule. Leaving out one word at a time in all nine courses: 162 rules fit the shown answer, 134 bring their own, 0 do neither. A tile that is not on offer is never asked for |
| A second noted rule stayed open for good | Only the rule that is shown is noted |
| The guide promised a review the next day | Guide and limits say that Today takes up new rules one at a time. The load a day is unchanged |
| Today did not count rule sentences | Preview and summary count them |
| Damaged notes stopped the app or a backup | Each damaged note is dropped, at start and on import |
| hablé read as hablo, sei as six | A detector can name accents that silence it. `sei` counts as a number only after a verb such as ho |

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

After the review fixes, on `ebc972e8` (later edits touch only this report and `release/KNOWN_LIMITATIONS.md`): `scripts/cloud/gates.sh full` once, all nine gates pass (typecheck, lint, i18n, goldens, unit, integration, content, audio, identity). `gates.sh web` once, all five pass (export, no diagnostics, entry budget, browser smoke, user-guide walk). The browser runs do not open the rule screens; those are covered by the integration tests. The one failure of the first run, a time limit in `interaction-repair.test.ts`, is gone with the fix merged from `phase-5/self-trial`.

## Left for the owner

Thirty real wrong answers per language, if available, and a look at the rule box on a real phone with large text. Both optional.
