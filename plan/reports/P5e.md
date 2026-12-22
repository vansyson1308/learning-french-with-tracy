# P5e — Lỗi thường gặp của bạn

Ngày 2026-12-22 · nhánh `phase-5/grammar-mistakes` · prompt `plan/prompts/P5e-mistake-driven-grammar.md`.

## Tóm tắt (tiếng Việt)

1. **Trả lời sai thì app gọi tên quy tắc**, nếu nhận ra chắc chắn. Tám ngôn ngữ, mỗi ngôn ngữ 9 hoặc 10 quy tắc mà người Việt mới học hay sai. Không chắc thì app im lặng.
2. **Sửa xong phải tự làm lại ngay.** Chạm vào một đáp án chỉ làm hiện quy tắc. Gõ hoặc xếp được câu đúng thì quy tắc mới coi như xong.
3. **Sai cùng một quy tắc ở hai câu khác nhau** thì quy tắc đó có thẻ ôn, lần đầu vào hôm sau.
4. **Ôn trộn:** từ ba quy tắc đã ôn hai lần trở lên thì xen lẫn nhau, kèm một dòng nói vì sao thấy khó hơn.
5. **Không đổi điểm.** Quy tắc được tìm sau khi đã chấm. Bài kiểm tra, xếp lớp và đề thi không xem tới phần này.
6. **App không lưu câu người học viết**, chỉ lưu quy tắc nào và lúc nào.
7. **Chưa làm được:** chưa có người bản ngữ đọc các quy tắc; chưa chạy trên điện thoại, máy ảo hay trình duyệt.

## Rules and what they were run on

"Right sentences" is every target-language sentence the course authors or accepts, in lessons, writing, checkpoints and exam sets. Each was compared with the other right sentences close enough for a detector to speak: 0 tags. "Tagged" counts tags on wrong answers made of the course's own wrong options and of swapped, missing and extra tiles; none of those answers is one the grader accepts.

| Language | Rules | Right sentences | Tagged |
|---|---|---|---|
| English | 10 | 4,239 | 148 |
| German | 10 | 4,936 | 207 |
| Spanish | 9 | 4,304 | 68 |
| Italian | 9 | 3,101 | 251 |
| French (from Vietnamese and from English) | 9 | 1,186 | 89 |
| Japanese | 9 | 4,050 | 135 |
| Chinese | 9 | 4,399 | 102 |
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

## Decisions that differ from the prompt

- **The learner's own sentence is not kept.** Review uses the course's examples. The wrong sentence shown during a repair lives in memory only.
- **`ruleFix` is a mark on existing typed and tile exercises**, not a new exercise type, so grading, input and accessibility stay those already tested.
- **The graders emit no `errorTags`.** Tags are computed beside them, so that no change to a rule can touch a verdict.
- **Speech, listening, dictation and translation into Vietnamese give no tags.** Speech recognition rewrites what was said, and a transcript is never kept.
- **After a tapped mistake in Japanese, Chinese and Korean** the learner builds an example of the same rule instead of the sentence itself, because those lessons have no tiles for it.

## Found on the way

- `shared-cards-fr-vi.test.ts` set the clock and never gave it back, which broke `trial-hooks.test.ts` when it ran later. Fixed.
- The Korean course accepts `나가 몇 살이에요?`, which looks like a wrongly generated form. Not changed here.

## Gates

`scripts/cloud/gates.sh full`, once, on a machine at load 12 with 4 cores: typecheck, lint, i18n, goldens, content, audio and identity pass; integration 182 of 182; unit 4,027 pass, 10 skipped, **1 failed**. The failure is the Korean request-phrase test of `interaction-repair.test.ts`, which ran 7.2 s against a limit of 5 s. This branch does not touch that code. `phase-5/self-trial` has since received the fix (`7e38bdab`), and there the same test takes about a quarter of the time; with a longer limit it passes here too. The browser gates were not run.

## Left for the owner

Thirty real wrong answers per language, if available, and a look at the rule box on a real phone with large text. Both optional.
