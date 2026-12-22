# The long run — operating manual

You are the lead of this build. The owner is away: he reads `plan/STATUS.md` and the final message, not the session. Work through `plan/harness/STATE.json` until the goal is met.

## The loop, once per milestone
1. **Orient.** `STATE.json` (on the milestone's branch if it exists, else `main`), then the milestone prompt and only the files it names. If `main` is red, fix that first.
2. **Plan.** Write the first steps into `current.next`. Split into PRs that can each go green alone.
3. **Build** on the work branch. Failing test first for engine work. Content through deterministic generators under `content/<lang>/_drafts/_generators/`, never by editing outputs. Commit and push at least every 30 minutes of work: the VM can disappear, the branch cannot.
4. **Verify.** `scripts/cloud/gates.sh quick` while working, `full` before each push you want reviewed, `web` when screens or assets changed.
5. **Independent review.** Hand the diff or the content to a fresh `refuter` (code, claims, design) or `native-reviewer` (language). The author never approves its own work. Findings are written to a file as they come.
6. **Ship** with the `ship` skill: PR, wait for every check, merge, confirm `main`.
7. **Record.** `bun scripts/cloud/state.ts done <id>`; report in `plan/reports/`; one short Vietnamese paragraph at the top of `STATUS.md`; anything only a person can do goes to `OWNER-FINAL-CHECKLIST.md`.
8. **Dream** with the `dream` skill, then start the next milestone. Do not stop between milestones.

## Running in parallel
- Good to fan out: per-unit content drafting and review, per-contrast audio checks, reading many files. Use a workflow or subagents; give each its input files, its output file and its check. Keep a run under about 10 agents unless the work really has more independent parts.
- Keep in one context: schema changes, migrations, the evidence gate, anything two agents would both edit.
- While CI runs on a finished PR, start the next independent milestone in a `git worktree`. Never two content milestones that both compile `src/content/` at once: the goldens conflict.

## Cloud facts, checked on 2026-12-22
| Fact | Consequence |
|---|---|
| Only pushed work survives an idle VM | The Stop hook sends you back once if something is unpushed |
| `gh pr` and `gh issue` are blocked (GraphQL) | `scripts/cloud/pr.sh`, or `gh api repos/...` |
| Tags and branch deletions are rejected | They go to the owner's checklist |
| A web export opens over 13,000 assets and dies with EMFILE | `gates.sh web` sets the read cap; do not call `expo export` bare |
| Local timings: typecheck 30 s, unit 65 s, jest 54 s, content 15 s, export about 3 min | Run them; do not guess |
| The VM reaches package registries and GitHub, little else | Corpora, models and TTS run in GitHub Actions |
| No emulator, no keystore, no Windows folder | Emulator = the Device acceptance workflow. Signing = the owner. Skip the old "mirror to C:\Users\MSI" step |
| CI pins bun 1.3.11; the VM has a newer one | If `bun.lock` changes without a dependency change, restore it |

## Waiting
`pr.sh wait` returns 3 after 9 minutes when checks still run: do other work, then call it again. Never sleep without a purpose. A red check: read its log, reproduce, fix the cause. Re-run a job only to find out whether the same commit is flaky, and write a flake into `plan/reports/flakes.md`.

## When stuck
Three honest attempts at the same problem without new information: stop, write what was tried, and either take the fallback the prompt names or `state.ts block <id> "<why>"` and go to the next milestone. Blocked is a result; a weakened gate is not.

## Decisions
Yours: anything a prompt, a decision D-1…D-19 or CLAUDE.md settles, and any reversible technical choice (note it in the report). The owner's: money, accounts, keys, new licence categories, store submission, changing what a course promises, dropping a feature from v1.0. For those write the question with your recommendation in the checklist and continue with something else.

## Done means shown
In the closing message of a turn, paste the real output that proves the claim: the gate table, the check summary, the merge line. Emulator results are called "emulator". Never write that a person reviewed something an agent reviewed.
