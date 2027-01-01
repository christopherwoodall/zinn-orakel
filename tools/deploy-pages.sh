#!/bin/bash
# ZINN-ORAKEL 2000 — deploy dist/ to GitHub Pages (orphan gh-pages branch).
# Run AFTER: git push origin main && gh repo edit --visibility public
set -e
cd "$(dirname "$0")/.."
npm run build

DIST=$(mktemp -d)
cp -R dist/. "$DIST/"
cd "$DIST"
git init -q
git checkout -q -b gh-pages
git add -A
git commit -qm "deploy: ZINN-ORAKEL 2000 $(date -u +%Y-%m-%dT%H:%M:%SZ)"
git remote add origin https://github.com/christopherwoodall/zinn-orakel.git
git push -qf origin gh-pages
echo "DEPLOYED -> https://christopherwoodall.github.io/zinn-orakel/"
