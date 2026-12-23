#!/usr/bin/env bash
# Copies the whole history into one file outside the repository. An existing copy is never overwritten.
set -eu
dir=${CARGO_PILOT_BACKUP_DIR:-$HOME/cargo-pilot-backups}
mkdir -p "$dir"
file=$dir/$(date +%Y-%m-%d-%H%M%S)-$(git rev-parse --short HEAD).bundle
git bundle create "$file.part" --all 2>/dev/null
git bundle verify "$file.part" >/dev/null 2>&1
mv "$file.part" "$file"
echo "backup: $file"
unpushed=$(git rev-list --count --branches --not --remotes)
[ "$unpushed" -eq 0 ] || echo "WARNING: $unpushed commit(s) exist only on this machine. Push them."
