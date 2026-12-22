---
name: ship
description: Take a finished branch to main in a cloud session - gates, fresh review, PR over REST, wait for every check, merge, confirm main. Use whenever a branch is ready to merge.
---
1. Merge the newest `origin/main` into the branch (the clone may be shallow: `git fetch --unshallow origin main` once before the first merge). Then `bun scripts/golden.ts --check`.
2. `scripts/cloud/gates.sh full`; also `web` when screens, assets or routes changed. Fix causes; never loosen a gate, a budget or a test to pass.
3. Give the diff range and the milestone prompt to the `refuter` agent. Fix P0 and P1, then have it look at the fixes. Content also needs its D-10 record.
4. Write the PR body to a file outside the repo: what changed and why, gates with their real results, what was not verified, owner actions. `scripts/cloud/pr.sh create "<conventional title>" <file>`.
5. `scripts/cloud/pr.sh wait`. Exit 3 means still running: do other work, call it again. Exit 1: read the log of the failed job (`gh api repos/<owner>/<repo>/actions/jobs/<id>/logs`), reproduce, fix, push.
6. `scripts/cloud/pr.sh merge <n>`. The script refuses unless every check on the head is green; do not go around it. The owner's standing permission to merge covers exactly this case.
7. When the runs on `main` finish, look at them. If `main` is red, that is the next task.

An audio or lexicon workflow commits to the branch by itself. Afterwards pull, and push a commit of your own so that the PR's checks test the new head.
