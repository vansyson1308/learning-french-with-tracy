# P5j — App tự chứng minh

Ngày 2026-12-22 · nhánh `phase-5/self-trial` · prompt `plan/prompts/P5j-self-trial.md`.

## Tóm tắt (tiếng Việt)

1. **Người học tự so hai cách học trên chính các từ của mình.** Ba câu hỏi: đoán nghĩa trước khi học, được hỏi từ ngay trong truyện, gặp từ trong câu mới. Không chạy gì cho đến khi người học bấm bắt đầu; dừng lúc nào cũng được.
2. **Chia từ ngẫu nhiên và cân bằng** theo ngôn ngữ, từ loại và độ dài. Mỗi từ được chia một lần rồi giữ nguyên.
3. **Kết quả là câu trả lời đầu tiên, không gợi ý, sau ít nhất 7 ngày.** Dưới 60 từ mỗi nhóm, app chỉ nói "đang thu thập".
4. **App nhìn kết quả sau từng câu trả lời mà vẫn không dễ kết luận bừa:** mô phỏng khi hai cách thật ra như nhau, app chọn nhầm một cách trong 2,4–4,3 % số lần.
5. **Phần lớn thử nghiệm sẽ kết thúc bằng "không thấy khác biệt rõ".** Chênh lệch thật 5 điểm chỉ thấy được trong khoảng một phần năm số lần, 10 điểm khoảng 70 %, 20 điểm thì luôn thấy.
6. **Không có gì rời máy.** Tệp chia sẻ chỉ có số lượng.
7. **Chưa làm được:** chưa ai chạy hết một thử nghiệm thật; chưa thử trên điện thoại.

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

## Known weakness of the outcome

The schedule brings well-remembered words back later, so the first answer after seven days comes at different delays in the two arms. This pulls the arms together: it can hide a difference; it does not invent one. The screen shows the usual delay of each arm.

The story trial compares two whole ways, not only a question: a word asked in the story has had its review, a word of the other arm waits for Today. If the learner skips Today for a week, that word is met again without a review in between. The result then says which way kept the word better for this learner, not that the question itself did it.

## Gates

@@gates@@
