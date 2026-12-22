#!/usr/bin/env bash
# One bounded part of a corpus download (human-speech-source.yml, P5g session A).
#
# Every transfer goes through scripts/ci/fetch-large.sh, which goes on from the last byte of its
# .part file after a dropped connection; this script only walks the corpus's archives, hands it the
# mirrors, skips what is complete, and stops after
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
  left=$((seconds - SECONDS))
  if [ "$left" -gt 30 ]; then bash "$here/fetch-large.sh" "$left" "$dir/$name" "${urls[@]}" < /dev/null || true; fi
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
