#!/usr/bin/env bash
# Pull requests over the GitHub REST API ('gh pr' needs GraphQL, which cloud sessions block).
#   pr.sh brief                          main + open PRs in a few lines
#   pr.sh create "<title>" <body-file>   PR from the current branch to main
#   pr.sh checks [ref]                   latest result per check on a commit (default HEAD)
#   pr.sh wait [ref] [minutes]           poll until every check finished (default 9 min, then exit 3 = still running)
#   pr.sh merge <number>                 merge commit, only when every check on the PR head is green
#   pr.sh rerun <run-id>                 re-run the failed jobs of a run (to tell a flake from a bug)
#   pr.sh dispatch <workflow.yml> <ref> [key=value ...]
set -euo pipefail
slug="$(git remote get-url origin | sed -E 's#(\.git)?/?$##; s#.*[/:]([^/]+/[^/]+)$#\1#')"
R="repos/$slug"
MIN_CHECKS="${MIN_CHECKS:-20}" # a PR runs 22 (CI on push and on pull_request, plus the device shards); fewer = still registering

checks_json() { # newest attempt per check in each suite, so a red push run is never hidden by a green PR run
  gh api --paginate "$R/commits/$1/check-runs?per_page=100&filter=latest" --jq '.check_runs[] | {name, status, conclusion, details_url}' | jq -s .
}
summary() {
  jq -r '"\(length) checks: \(map(select(.status!="completed"))|length) running, \(map(select(.status=="completed" and (.conclusion|IN("success","skipped","neutral"))))|length) ok, \(map(select(.status=="completed" and (.conclusion|IN("success","skipped","neutral")|not)))|length) failed",
         (.[] | select(.status=="completed" and (.conclusion|IN("success","skipped","neutral")|not)) | "  FAILED \(.name) (\(.conclusion)) \(.details_url)")'
}

case "${1:-}" in
  brief)
    echo "main: $(gh api "$R/commits/main" --jq '.sha[0:8] + " " + (.commit.message|split("\n")[0])')"
    for wf in ci.yml device-acceptance.yml; do
      gh api "$R/actions/workflows/$wf/runs?branch=main&per_page=1" --jq '.workflow_runs[0] | "  \(.name): \(.conclusion // .status) on \(.head_sha[0:8]) (\(.created_at[0:10]))"'
    done
    echo "open PRs:"
    gh api "$R/pulls?state=open&per_page=20" --jq 'if length==0 then "  none" else .[] | "  #\(.number) \(.head.ref): \(.title)" end'
    ;;
  create)
    gh api "$R/pulls" -f title="$2" -f head="$(git branch --show-current)" -f base=main -F body=@"$3" --jq '"#\(.number) \(.html_url)"'
    ;;
  checks)
    sha="$(git rev-parse "${2:-HEAD}")"
    checks_json "$sha" | summary
    ;;
  wait)
    sha="$(git rev-parse "${2:-HEAD}")"
    end=$((SECONDS + ${3:-9} * 60))
    while :; do
      json="$(checks_json "$sha")"
      total="$(jq length <<<"$json")"
      running="$(jq '[.[]|select(.status!="completed")]|length' <<<"$json")"
      if [ "$total" -ge "$MIN_CHECKS" ] && [ "$running" = 0 ]; then
        out="$(summary <<<"$json")"; echo "$out"
        [[ "$out" == *", 0 failed"* ]] && exit 0 || exit 1
      fi
      if [ "$SECONDS" -ge "$end" ]; then summary <<<"$json"; echo "still running"; exit 3; fi
      sleep 30
    done
    ;;
  merge)
    head="$(gh api "$R/pulls/$2" --jq .head.sha)"
    json="$(checks_json "$head")"
    out="$(summary <<<"$json")"; echo "$out"
    if [ "$(jq length <<<"$json")" -lt "$MIN_CHECKS" ] || [ "$(jq '[.[]|select(.status!="completed")]|length' <<<"$json")" != 0 ] || [[ "$out" != *", 0 failed"* ]]; then
      echo "not merged: every check on ${head:0:8} must be finished and green"; exit 1
    fi
    # sha: refuses when someone pushed after the checks were read
    gh api -X PUT "$R/pulls/$2/merge" -f merge_method=merge -f sha="$head" --jq '"merged: \(.sha[0:8])"'
    ;;
  rerun)
    gh api -X POST "$R/actions/runs/$2/rerun-failed-jobs" >/dev/null && echo "re-running failed jobs of $2"
    ;;
  dispatch)
    wf="$2"; ref="$3"; shift 3
    inputs='{}'
    for kv in "$@"; do inputs="$(jq --arg k "${kv%%=*}" --arg v "${kv#*=}" '.[$k]=$v' <<<"$inputs")"; done
    jq -n --arg ref "$ref" --argjson inputs "$inputs" '{ref:$ref, inputs:$inputs}' |
      gh api -X POST "$R/actions/workflows/$wf/dispatches" --input - >/dev/null
    echo "dispatched $wf on $ref"
    ;;
  *) sed -n '2,10p' "$0"; exit 2 ;;
esac
