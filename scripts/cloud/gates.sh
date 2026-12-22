#!/usr/bin/env bash
# One entry point for the local gates. Usage: scripts/cloud/gates.sh quick|full|web|all
# Prints one line per gate and the tail of whatever failed; exit code 1 when any gate failed.
#   quick  types, lint, i18n catalogue, goldens
#   full   quick + unit, integration, content drift, audio baseline, release identity
#   web    web export (release), entry budget, browser smoke + user-guide walk
# LanguageTool, the Vietnamese export and the six emulator shards run in CI only.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1
tier="${1:-quick}"
logs="$(mktemp -d)"
failed=0
export CI=1

gate() {
  local name="$1"; shift
  local start=$SECONDS
  if "$@" >"$logs/$name.log" 2>&1; then
    printf 'PASS  %-18s %4ss\n' "$name" $((SECONDS - start))
  else
    failed=1
    printf 'FAIL  %-18s %4ss  %s\n' "$name" $((SECONDS - start)) "$logs/$name.log"
    tail -25 "$logs/$name.log" | sed 's/^/      /'
  fi
}

quick() {
  gate typecheck bunx tsc --noEmit
  gate lint bun run lint
  gate i18n bun scripts/i18n-keys.ts --check
  gate golden bun scripts/golden.ts --check
}
# The unit tests run on the Bun version CI pins (another one has another zlib and another JavaScriptCore; #74).
# LFT_BUN names that binary; without it a different local version is said aloud.
unit() {
  local pinned; pinned="$(grep -m1 -o 'bun-version: [0-9.]*' .github/workflows/ci.yml | cut -d' ' -f2)"
  if [ -n "${LFT_BUN:-}" ]; then PATH="$(dirname "$LFT_BUN"):$PATH"; export PATH; fi
  gate unit bun run test
  [ "$(bun --version)" = "$pinned" ] || echo "NOTE  unit ran on Bun $(bun --version), CI uses $pinned (set LFT_BUN)"
}
full() {
  quick
  unit
  gate integration bunx jest
  gate content bun run content:check
  gate audio bun run audio:check
  gate identity bun run release:identity
}
web() {
  # More than 13,000 assets: without the read cap Metro dies with EMFILE on a cloud VM and
  # leaves an empty dist/, which then looks like a broken onboarding in the browser test.
  # Worktrees that share node_modules also share Metro's cache in TMPDIR, and it remembers another checkout's src/app.
  METRO_TMP="${TMPDIR:-/tmp}/metro-$(pwd | cksum | cut -d' ' -f1)"
  mkdir -p "$METRO_TMP"
  gate export env TMPDIR="$METRO_TMP" NODE_OPTIONS="--require $PWD/scripts/lib/fs-read-limit-preload.cjs" bunx expo export --platform web --output-dir dist
  if [ ! -f dist/index.html ]; then
    echo "SKIP  browser gates: the export produced no dist/index.html"
    failed=1
    return
  fi
  gate no-diagnostics bun scripts/check-diagnostics-export.ts dist --absent
  gate entry-budget bun scripts/check-web-entry.ts dist
  gate e2e-web bun run e2e:web dist
  gate e2e-guide bun run e2e:guide dist
}

case "$tier" in
  quick) quick ;;
  full) full ;;
  web) web ;;
  all) full; web ;;
  *) echo "usage: $0 quick|full|web|all"; exit 2 ;;
esac
[ "$failed" = 0 ] && echo "ALL GREEN ($tier) on $(git rev-parse --short HEAD), $(git status --porcelain | wc -l | tr -d ' ') changed file(s)"
exit "$failed"
