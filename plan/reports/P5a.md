# P5a — Lịch ôn nhìn thấy được, chỉnh theo trí nhớ người học, chuỗi ngày nhẹ nhàng

Ngày 2026-12-22 · nhánh `phase-5/fsrs-visible` · prompt `plan/prompts/P5a-fsrs-visible.md`.

## Tóm tắt (tiếng Việt)

1. **Lịch ôn không còn là hộp đen.** Tab Luyện tập cho xem số từ đến hạn trong 7 ngày tới và ước tính phần trăm từ bạn còn nhớ. Sau mỗi câu trả lời, app nói vì sao hỏi từ đó lúc này và khi nào từ trở lại. Hồ sơ xếp từ vựng theo bốn mức nhớ.
2. **Lịch riêng cho từng người.** Có đủ 400 lượt ôn thì người học tự bấm nút để app tính lịch từ lịch sử của họ, trên máy, trong khoảng 2 giây. App chỉ dùng lịch mới nếu nó đoán đúng hơn trên các lượt ôn được để riêng ra kiểm tra.
3. **Quay lại không bị phạt.** Nghỉ quá ba ngày thì phiên đầu chỉ khoảng 5 phút, gồm những từ còn dễ nhớ. App không đếm số từ đã chờ.
4. **Chuỗi ngày.** Mỗi tuần được nghỉ hai ngày. Nghỉ lâu hơn thì chuỗi "đang nghỉ", không "mất".
5. **Chưa có nhắc học.** Cần thư viện và quyền mới; đã ghi vào checklist kèm đề xuất.

## What changed

- **Engine.** ts-fsrs 5.4.1 with FSRS-6 (21 weights) was already in use. `fsrs-fit.ts` fits the weights to the learner's own log: bounded coordinate sweeps over the mean log loss, only on reviews a day or more after the one before, the latest part of the log held out. Each weight stays in a narrow range, so that a row of right answers never gets gaps beyond about twice the default ones: the held-out reviews come from the default schedule and cannot judge longer gaps. The fit must win by two standard errors and 1 %, and its answer changes only every 200 reviews, so pressing again does not wear it down. When it is adopted, stability and difficulty are worked out again from the whole history, which is what the check judged. Going back to the default does the same and brings forward the reviews that the default would ask sooner. `memory-fit.ts` runs one sweep at a time within 2 s and stores the result per target language with its provenance. The scheduler is built per weight list; without a fit it is the default, and the scheduling goldens are unchanged.
- **Data.** Persist version 12 adds `memoryFits`. Migration, fixture, backup and restore are covered; a broken or foreign entry falls back to the default schedule, in storage and in a backup.
- **Views.** `memory-view.ts` computes the forecast, the estimated recall, the bands and "why now" from the cards; nothing else is stored.
- **Coming back** (E39). More than three days away and at least five words due: 5 minutes, 10 reviews, no new item, best-remembered words first. The backlog is spread at about ten words a day, and more than 30 waiting words are never counted out.
- **Streak.** Two free days off a week, no notification, no "lost" wording. Profile shows days practised out of 30 and goals shown in checkpoints instead of minutes (E41).

## Decisions

- **No reminders.** The prompt allows them only at a time the learner sets. No library in the app can send one, and a new permission belongs to the owner. Recorded with a proposal in `plan/OWNER-FINAL-CHECKLIST.md`.
- **The fit is a button, not a background job.** It changes when words come back, so the learner asks for it and can undo it. If an answer, an undo or a restore comes in while it works, it changes nothing.
- **The daily goal stays in XP**, about one point an answered item. Minutes would reward a slow screen.

## What the fresh reviewer found (1 P0, 7 P1, 7 P2; all fixed)

- The first version could send a word a year away after three right answers, and the reset did not bring it back. In the reviewer's simulation of a learner who is always right the gaps were 24, 365 and 366 days; they are now 4, 23 and 106 (default: 2, 11 and 46).
- 15 of 30 simulated learners who are exactly like the default got a schedule of their own by pressing again and again, all of them worse than the default. Now 1 of 30.
- Four texts promised more than the app did: the way back after a pause, the count of waiting words, "in about a day" for a word due in ten minutes, and the check of the fit.
- Known limit: a review with four choices can be right by guessing. FSRS has no term for that, so estimates of recall run a little high.

## Gates

`scripts/cloud/gates.sh full` and `web` pass locally; the pull request lists the CI results. Not run: a device or a screen reader.

## Left for the owner

Reminders (decision) and a look at the new cards on a real phone, both in `plan/OWNER-FINAL-CHECKLIST.md`.
