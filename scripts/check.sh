#!/usr/bin/env bash
# The checks of the pre-commit hook and of CI. Usage: scripts/check.sh [backend] [frontend]; none means both.
set -u
cd "$(dirname "$0")/.."
[ $# -eq 0 ] && set -- backend frontend

backend() { cd app-be && ./gradlew test --console=plain; }
frontend() { cd app-fe && pnpm run check; }

logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT
pids=()
for part in "$@"; do
  case $part in backend | frontend) ;; *) echo "unknown part: $part" >&2; exit 2 ;; esac
  ("$part") >"$logs/$part" 2>&1 &
  pids+=($!)
done
status=0
for part in "$@"; do
  if wait "${pids[0]}"; then echo "ok      $part"; else echo "FAILED  $part"; cat "$logs/$part"; status=1; fi
  pids=("${pids[@]:1}")
done
exit $status
