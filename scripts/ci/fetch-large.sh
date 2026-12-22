#!/usr/bin/env bash
# A large file (gigabytes) in bounded time, resuming where a dropped connection or a killed step stopped.
#
# Not scripts/ci/fetch.sh: with `--retry`, curl 8.5 reads the size of the partial file once, at the start, and cuts the
# file back to that size before every retry of its own, so a 10 GB transfer that drops at 9 GB starts again. Here each
# try is a new curl, and `-C -` reads the size again. The bounds are the same kind: a transfer under the floor for
# 2 minutes is given up, and the whole call ends after <seconds>.
#
# Usage: scripts/ci/fetch-large.sh <seconds> <out> <url> [<mirror url> ...]
#   exit 0  <out> is complete (as many bytes as the server announces; the caller checks the hash)
#   exit 3  out of time or no server answers; <out>.part is kept, call again to go on
#   FETCH_SPEED_LIMIT (bytes/s, default 500000), FETCH_PAUSE (seconds between tries, default 5)
set -uo pipefail

seconds="${1:?usage: fetch-large.sh <seconds> <out> <url>...}"
out="${2:?usage: fetch-large.sh <seconds> <out> <url>...}"
shift 2
[ "$#" -gt 0 ] || { echo "fetch-large: no url" >&2; exit 2; }
part="$out.part"
mkdir -p "$(dirname "$out")"
# One line a minute, so that a slow transfer is visible in the log (it stops with this script).
( while sleep 60; do printf 'fetch-large: %s bytes\n' "$(stat -c %s "$part" 2>/dev/null || echo 0)"; done ) &
ticker=$!
stop_ticker() {
  # shellcheck disable=SC2046 # the ids are separate words
  kill "$ticker" $(pgrep -P "$ticker") 2>/dev/null
  wait "$ticker" 2>/dev/null
}
trap stop_ticker EXIT
size() { stat -c %s "$part" 2>/dev/null || echo 0; }
done_with() {
  mv -f "$part" "$out"
  echo "fetch-large: $1 → $out ($(stat -c %s "$out") bytes, ${SECONDS} s)"
  exit 0
}

barren=0 # tries in a row, over all servers, that brought nothing
while :; do
  for url in "$@"; do
    # Stay with a server as long as it brings bytes.
    while :; do
      left=$((seconds - SECONDS))
      if [ "$left" -le 0 ]; then
        echo "fetch-large: out of time at $(size) bytes"
        exit 3
      fi
      before="$(size)"
      code="$(curl --fail --location --silent --show-error --connect-timeout 20 --max-time "$left" \
        --speed-limit "${FETCH_SPEED_LIMIT:-500000}" --speed-time 120 -C - -o "$part" -w '%{http_code}' "$url" < /dev/null)"
      status=$?
      # curl calls "416 nothing left" a success too, also when the part is longer than the file.
      if [ "$status" -eq 0 ] && [ "$code" != 416 ]; then done_with "$url"; fi
      after="$(size)"
      echo "fetch-large: $url stopped (curl $status, http $code) at $after bytes, $((after - before)) more than before"
      if [ "$code" = 416 ]; then
        # Nothing is left to ask for: complete, or longer than the file and therefore wrong.
        whole="$(curl --fail --location --silent --head --connect-timeout 20 --max-time 60 "$url" | tr -d '\r' | awk 'tolower($1)=="content-length:"{n=$2} END{print n}')"
        if [ -n "$whole" ] && [ "$whole" = "$after" ]; then done_with "$url"; fi
        if [ -n "$whole" ]; then rm -f "${part:?}"; fi
      fi
      sleep "${FETCH_PAUSE:-5}"
      if [ "$after" -le "$before" ]; then break; fi
      barren=0
    done
    # Mirrors refuse a busy client for minutes at a time: wait longer after each try, six and a half minutes in all.
    barren=$((barren + 1))
    if [ "$barren" -ge 12 ]; then
      echo "fetch-large: $barren tries in a row brought nothing; stopped at $(size) bytes"
      exit 3
    fi
    sleep $((${FETCH_PAUSE:-5} * barren))
  done
done
