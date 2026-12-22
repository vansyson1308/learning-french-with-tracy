# P5j — App tự chứng minh (on-device self-trials)

Read `plan/11-BREAKTHROUGHS.md` §4, `plan/research/EVIDENCE.md`, `release/PRIVACY_POLICY.md`, `src/lib/learning/review-log.ts`. Branch `phase-5/self-trial`. After P5g, P5h, P5i. Off by default; the learner turns it on.

## Tasks
1. **Engine `src/lib/trial/` (pure).** A trial has a question in Vietnamese, two arms that are **both** good teaching, eligible items, one outcome fixed in advance, and an end rule. Items go to arms by a seeded hash, balanced on word length and part of speech. Assignment is stored, never recomputed.
2. **Outcome.** First answer without a hint, at least 7 days after learning. Report a Beta-Binomial posterior for each arm and the probability that the difference is above zero, with a plain range. Show nothing but "đang thu thập" before 60 outcomes per arm; until the 95 % interval of the difference excludes zero, the conclusion is "chưa đủ dữ liệu để kết luận". Peeking must not change the rule: test by simulation that with no true difference the app declares a winner in ≤ 5 % of 2,000 runs, looking after every outcome. Adjust the threshold until this holds and record it.
3. **First trials.** Predict-before-teaching vs ordinary introduction (P5h); in-story prompt vs card only (P5i); new sentence vs same sentence at review of stable words (E24).
4. **Screen.** "Thử nghiệm của bạn": what is compared, how many words so far, the result with its certainty, stop at any time. Vietnamese a 15-year-old understands; no p-values.
5. **Privacy.** Nothing leaves the phone. "Chia sẻ kết quả" writes a file with counts only, no words or dates, which the learner may send by hand. Update the privacy inventory.

## Definition of Done
Simulation report `content/reports/self-trial-simulation.json` (false-winner rate, and the number of words needed to see 5, 10 and 20 points); engine tests; migration and backup; screen in vi and en; docs; report `plan/reports/P5j.md`; every check green.
