#!/usr/bin/env bash
# BES3 Workshop — single local verification gate.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo '==> git diff --check'
git diff --check

echo '==> node tools/check-workshop-light.mjs'
node tools/check-workshop-light.mjs

echo '==> node tools/check-all.mjs'
node tools/check-all.mjs

echo '==> Checking the public release tree'
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
node tools/public-tree.mjs --out "$work/public"

echo 'ALL GATES PASSED'
