#!/usr/bin/env bash
# The checks of the pre-commit hook and of CI. Usage: scripts/check.sh [spec] [backend] [frontend]; none means all.
set -u
cd "$(dirname "$0")/.."
[ $# -eq 0 ] && set -- spec backend frontend

# Documents, screens and tests agree. Takes a second.
spec() { node scripts/spec-check.mjs; }
backend() { cd app-be && ./gradlew test --console=plain; }
# Beside the backend, which takes longer anyway, lint and types run one after the other, to save memory.
case " $* " in *" backend "*) export pnpm_config_workspace_concurrency=1 ;; esac
frontend() { cd app-fe && pnpm run check; }

logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT
pids=()
for part in "$@"; do
  case $part in spec | backend | frontend) ;; *) echo "unknown part: $part" >&2; exit 2 ;; esac
  ("$part") >"$logs/$part" 2>&1 &
  pids+=($!)
done
status=0
for part in "$@"; do
  if wait "${pids[0]}"; then echo "ok      $part"; [ "$part" = spec ] && cat "$logs/$part"; else echo "FAILED  $part"; cat "$logs/$part"; status=1; fi
  pids=("${pids[@]:1}")
done
exit $status
