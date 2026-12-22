#!/usr/bin/env bash
# One bounded part of a corpus download (human-speech-source.yml, P5g session A).
#
# Every transfer goes through scripts/ci/fetch.sh, which resumes its .part file; this script
# only walks the corpus's archives and mirrors, skips what is complete, and stops after
# <seconds> so that the calling step ends inside its own timeout. Running out of time is not an
# error (the next step resumes) except in the part marked "last".
#
# Usage: scripts/ci/ear-download.sh <corpus id> <directory> <seconds> [last]
set -uo pipefail

corpus="${1:?corpus id}"
dir="${2:?directory}"
seconds="${3:?seconds}"
last="${4:-}"
here="$(cd "$(dirname "$0")" && pwd)"

list="$(bun "$here/../ear-source.ts" urls --corpus "$corpus")" || exit 1
missing=0
while IFS=$'\t' read -r name rest; do
  if [ -f "$dir/$name" ]; then continue; fi
  IFS=$'\t' read -ra urls <<< "$rest"
  for url in "${urls[@]}"; do
    left=$((seconds - SECONDS))
    if [ "$left" -le 30 ]; then break; fi
    # A mirror that stays under 500 kB/s for 2 minutes makes way for the next one.
    if FETCH_SPEED_LIMIT=500000 timeout "$left" bash "$here/fetch.sh" "$url" "$dir/$name" < /dev/null; then break; fi
    echo "stopped: $url (the next try resumes)"
  done
  if [ ! -f "$dir/$name" ]; then missing=$((missing + 1)); fi
done <<< "$list"
ls -la "$dir"
if [ "$missing" -gt 0 ]; then
  if [ "$last" = last ]; then
    echo "::error::$missing archive(s) of $corpus not complete after the last part"
    exit 1
  fi
  echo "$missing archive(s) not complete yet"
fi
