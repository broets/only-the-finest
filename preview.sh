#!/bin/sh
# Copies dev's files into main's dev/ folder, so https://broets.github.io/only-the-finest/dev/ shows them. Run from a clean dev branch. Every test has to pass first.
set -e
[ "$(git branch --show-current)" = dev ] && [ -z "$(git status --porcelain)" ] || { echo "Commit your work on dev first."; exit 1; }
sh test/run.sh || { echo "Tests failed. The preview was not touched."; exit 1; }
git switch -q main; git pull -q --ff-only; rm -rf dev; mkdir dev
for f in index.html sw.js icon.png card.png; do git show dev:$f > dev/$f; done
mkdir dev/data; git show dev:data/places.json > dev/data/places.json
git archive dev impostor | tar -x -C dev; rm -rf dev/impostor/test
git add -A dev; git commit -qm "Refresh dev preview" || true; git push origin main; git switch -q dev
