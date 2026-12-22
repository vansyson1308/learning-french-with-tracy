---
name: dream
description: The imagination step after each merged milestone - replay what happened, tidy the learnings, imagine boldly, let a refuter kill weak ideas, keep at most one. Use after every milestone and when the owner asks for new ideas.
---
Dreaming does two jobs: it tidies memory and it finds what nobody asked for. Keep it to one sitting; it must not eat the build.

1. **Replay.** Read the milestone's report, its review findings, new flakes and the diff of `LEARNINGS.md`. What surprised you? What was done by hand twice? What did a reviewer catch that a test could have?
2. **Tidy.** Add the lessons to `plan/harness/LEARNINGS.md` (one line, dated). Merge duplicates. If a lesson can be a test, a validator or a guard rule, make it one now and delete the line.
3. **Imagine.** Start three `dreamer` agents at once with three different lenses. Do not judge while they write.
4. **Kill.** Drop what repeats. Give the best four to the `refuter` with their evidence. An idea survives only with an evidence row (or a cheap test that would create one), a kill criterion, no conflict with CLAUDE.md, and a cost that fits.
5. **Touch it.** For the best survivor build the smallest thing that can prove it wrong, on a `spike/<name>` branch: a pure function with a simulation, one screen in the web export, one language, five items. Look at it. A spike is never merged; it is evidence.
6. **Decide.** At most **one** idea per dream goes forward:
   - it improves a milestone already in the queue: change that prompt;
   - it is new and small and clearly better than something in v1.0: propose the swap in `OWNER-FINAL-CHECKLIST.md`, do not add it yourself;
   - everything else: a line in the seeds table of `DREAMS.md` for v1.1 or later.
7. **Write it down** in `plan/harness/DREAMS.md`: the ideas in a line each, what killed them, what was kept. In `STATUS.md` one Vietnamese sentence the owner will enjoy reading.

If the last two dreams kept nothing, skip steps 3 to 6 next time: the build matters more.
