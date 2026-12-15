#!/usr/bin/env bash
# BES3 Workshop — single local verification gate.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo '==> Checking staged and unstaged changes'
git diff --cached --check
git diff --check
sh -n githooks/pre-commit
for script in tools/*.sh; do bash -n "$script"; done
for script in tools/*.mjs; do node --check "$script"; done
echo '==> Checking generated files'
for generator in address-registry address-docs write-lab-tier-list; do
  node "tools/build-$generator.mjs" --check
done

echo '==> node tools/check-workshop-light.mjs'
node tools/check-workshop-light.mjs

echo '==> node tools/check-all.mjs'
node tools/check-all.mjs

echo '==> Checking the public release tree'
if [[ -f tools/github-release.sh ]]; then
  version=$(node -p "require('./web/workshop/write-policy.js').VERSION.version")
  bash tools/github-release.sh "$version" --dry-run
else
  work="$(mktemp -d)"
  trap 'rm -rf -- "$work"' EXIT
  node tools/public-tree.mjs --out "$work/public"
fi

echo 'ALL GATES PASSED'
