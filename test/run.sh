#!/bin/sh
# Runs every test on a copy, so the built page here keeps its real database address. Usage: sh test/run.sh
set -e
cd "$(dirname "$0")/.."; T=$(mktemp -d); cp -r . "$T/app"; cd "$T/app"; node build.js
node data/check.js
node --test test/places.test.js test/match.test.js test/rules.test.js test/engine.test.js impostor/test/engine.test.js > "$T/unit" 2>&1 || { cat "$T/unit"; exit 1; }; grep -E '^# (pass|fail)' "$T/unit"
for t in e2e bar impostor feel extras places admin open; do
  [ $t = places -o $t = admin -o $t = open ] && export PLACES="$PWD/test/places-sample.json"; node test/mock.js & M=$!; sleep 1; echo "== $t"
  python3 test/$t.py > "$T/$t" 2>&1 && ok=1 || ok=0; kill $M 2>/dev/null || true; wait $M 2>/dev/null || true; cat "$T/$t"
  [ $ok = 1 ] && grep -q '^ERRORS \[\]' "$T/$t" || { echo "FAILED: $t"; exit 1; }
done
rm -rf "$T"; echo "ALL PASSED"
