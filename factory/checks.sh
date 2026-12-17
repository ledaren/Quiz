#!/usr/bin/env bash
# julquiz checks. Run by factory/bin/gate with a job's worktree as working directory.
# Must not rewrite tracked files; any failure must exit non-zero.
set -euo pipefail

if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci --no-audit --no-fund
fi

for pkg in shared server client; do
  echo "== typecheck $pkg"
  (cd "$pkg" && npx tsc -p .)
done
echo "== tests"
npm test
echo "== build"
npm run build
