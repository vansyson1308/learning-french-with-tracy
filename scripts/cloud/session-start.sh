#!/usr/bin/env bash
# SessionStart hook: prepare a cloud VM and print the resume brief.
# Cloud only (CLAUDE_CODE_REMOTE=true); a local session exits at once.
# Never fails the session: every step reports its problem and goes on.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}" || exit 0

stamp=node_modules/.cloud-install.sha256
if ! sha256sum --check --status "$stamp" 2>/dev/null; then
  rm -f "$stamp"
  if timeout 240 bun install --frozen-lockfile >/tmp/cloud-install.log 2>&1; then
    sha256sum package.json bun.lock > "$stamp"
    echo "deps: installed (bun $(bun --version); CI pins its own version in ci.yml)"
  else
    echo "deps: INSTALL FAILED — see /tmp/cloud-install.log, then run: bun install --frozen-lockfile"
  fi
else
  echo "deps: up to date"
fi

timeout 40 bun scripts/cloud/state.ts brief 2>/dev/null || echo "state: could not read plan/harness/STATE.json"
# The work branch carries a newer STATE.json than main while a milestone is open.
branch="$(jq -r '.current.branch // ""' plan/harness/STATE.json 2>/dev/null)"
if [ -n "$branch" ] && [ "$branch" != "$(git branch --show-current)" ] && timeout 90 git fetch -q --depth=1 origin "$branch" 2>/dev/null; then
  if git show FETCH_HEAD:plan/harness/STATE.json >/tmp/branch-state.json 2>/dev/null && ! cmp -s /tmp/branch-state.json plan/harness/STATE.json; then
    echo "origin/$branch has its own STATE.json, newer than this one; its next steps:"
    jq -r '.current.next[] | "  - " + .' /tmp/branch-state.json
  else
    echo "work branch origin/$branch exists ($(git log -1 --format='%h %ad' --date=short FETCH_HEAD)); it is not checked out"
  fi
fi
here="$(git branch --show-current)"
if [ "$(timeout 20 git ls-remote origin "refs/heads/$here" 2>/dev/null | cut -f1)" = "$(git rev-parse HEAD)" ]; then pushed="everything pushed"; else pushed="HEAD is NOT what origin has"; fi
echo "git: branch $here, $(git status --porcelain | wc -l | tr -d ' ') changed file(s), $pushed"
timeout 40 bash scripts/cloud/pr.sh brief 2>/dev/null || echo "github: not reachable right now"
echo "next: follow plan/harness/LOOP.md. Gates: scripts/cloud/gates.sh. GitHub: scripts/cloud/pr.sh ('gh pr' and 'gh issue' do not work here)."
exit 0
