#!/usr/bin/env bash
# For CI: runs a command, and when it fails repeats the end of its output as an annotation. The page of the run shows annotations to
# everybody who may see the repository, but the full log only after signing in.
set -uo pipefail
log=$(mktemp)
"$@" 2>&1 | tee "$log"
status=$?
if [ $status -ne 0 ]; then
  # %, CR and LF have to be written this way, or GitHub cuts the text at the first line.
  text=$(tail -n 60 "$log" | sed 's/\x1b\[[0-9;]*[A-Za-z]//g' | tail -c 3500 | sed 's/%/%25/g; s/\r/%0D/g' | awk '{printf "%s%%0A", $0}')
  echo "::error title=$1 failed::$text"
fi
rm -f "$log"
exit $status
