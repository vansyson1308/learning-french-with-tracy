# P5j — App tự chứng minh

Ngày 2026-12-22 · nhánh `phase-5/self-trial` · prompt `plan/prompts/P5j-self-trial.md`.

## Tóm tắt (tiếng Việt)

1. **Người học tự so hai cách học trên chính các từ của mình.** Ba câu hỏi: đoán trước khi học, ôn từ ngay trong truyện hay ở Hôm nay, gặp từ trong câu mới. Không chạy gì cho đến khi người học bấm bắt đầu; dừng lúc nào cũng được.
2. **Chia từ ngẫu nhiên và cân bằng** theo ngôn ngữ, từ loại và độ dài. Mỗi từ được chia một lần rồi giữ nguyên.
3. **Kết quả là câu trả lời đầu tiên, không gợi ý, sau ít nhất 7 ngày.** Dưới 60 từ mỗi nhóm, app chỉ nói "đang thu thập".
4. **App nhìn kết quả sau từng câu trả lời mà vẫn không dễ kết luận bừa:** mô phỏng khi hai cách thật ra như nhau, app chọn nhầm một cách trong 2,4–4,3 % số lần.
5. **Phần lớn thử nghiệm sẽ không kết luận được gì, và app nói trước điều đó.** Với một khoá, sau một năm có khoảng 90 từ mỗi nhóm. Khi đó chênh lệch thật 20 điểm được thấy trong khoảng hai phần ba số lần, còn 10 điểm chỉ khoảng 13 %.
6. **Không có gì rời máy.** Tệp chia sẻ chỉ có số lượng.
7. **Phản biện bác bản đầu và đã sửa:** thử nghiệm trong truyện từng đếm hai nhóm trong điều kiện khác nhau, còn thời hạn "vài tuần" là sai.
8. **Chưa làm được:** chưa ai chạy hết một thử nghiệm thật; chưa thử trên điện thoại.

## What changed

- `src/lib/trial/stats.ts`: Beta(1, 1) posterior of each arm, the difference with its 95 % range, and the stricter level 2.9 that decides. `trial.ts`: assignment, outcome, ending, sharing. `available.ts`, `word.ts`: what a course can compare, and a word as the trial sees it.
- **Where a word joins.** Guess: when the first card of a new word is answered. Story: when the story is read to its end, so both arms hold words of stories that were read. New sentence: when the panel of a well-known word that has other sentences is shown. A word joins with the arm it was shown.
- **Without a trial nothing moves.** The Today plan, the story plan and the sentence are what they were (tests compare them), and the plan of a trial teaches the same words in the same order.
- `submitEvidence` notes an outcome only from a scheduled review; undo takes it back. A trial ends by itself at the first answer that decides it, or at 400 words in both arms, and then keeps counts only.
- Persist v15 (`trials`), fixture, backup round trip, invariant.
- Screen `/trial`, opened from Profile.

## Decisions that differ from the prompt

- **The conclusion needs more than the 95 % range.** With a look after every answer the plain 95 % rule names a false winner far too often, so the range is shown and the stricter level decides.
- **"Way A" and "Way B", not "usual" and "new".** Without a trial the app already does B.
- **After way A won, the learner may use it for every word.** Otherwise the result would change nothing. The switch is off until they turn it on.
- **One trial for all languages.** The words are balanced inside each language.

## What the refuter found, and what changed

A fresh reviewer simulated the real store, Today plan, stories and scheduler with a memory that is the same for both ways (zh-vi, up to 365 days).

- **The story trial was not fair.** Words of way B went on being asked in stories, and those answers did not count, so B's words were counted later and after more reviews. With no real difference B came out 2.0–2.8 points ahead. Now each word of either way gets one review first, in the story or in Today; the seven days count from there; and no word is asked in a story again before its outcome. The same simulation, 120 learners: −1.3 and +0.2 points in two halves (standard error 0.6), 1.09 reviews before the outcome in both ways, median delay 100 and 103 days.
- **Trials were offered that could never end.** A course must now have 200 words that could join, and a trial ends after a year.
- **The promised power was that of 400 words a way.** One course gives about 90. The report file, the guides and the screen now say so ("vài tháng", "chỉ thấy được chênh lệch lớn").
- **Way B of the new-sentence trial** sometimes showed the known sentence. It now always shows another one.
- **Undo** takes back exactly the undone answer, and also the end of a trial.
- **Texts:** a guess can be about the reading; a decided difference is usually smaller than shown; what stays of an ended trial.
- A damaged trial in storage no longer stops the app: it is left out when the app starts.

## Known weakness of the outcome

The schedule brings well-remembered words back later, so the outcome of the better way comes later. This pulls the two ways together and can hide a difference. The screen shows the usual delay of each.

## Gates

In the cloud session, 2026-12-22, together with P5c and `main` at ad3b8212:

- `gates.sh full` on `7dc798db`: green (types, lint, i18n, goldens, unit, integration, content drift, audio baseline, identity). The run before it had four unit failures: a clock that another test file left changed, a slow fit over its five-second limit, and a new Korean check that was too broad. The tests were repaired; no app code changed for them.
- `gates.sh web`, started on `85085587`, before those test repairs and the last merge of `main`: green (export, no diagnostics, entry budget, browser smoke, user-guide walk).

No phone and no emulator.
