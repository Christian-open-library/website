#!/bin/bash
# Nightly (cron on homebox): refresh the Browse page's list of works and the Download page's counts, and publish
# them if they changed. update_counts.py also refreshes the GitHub catalog and profile count.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -n "$(git status --porcelain)" ]; then echo "$(date '+%F %T') skipped: uncommitted changes in $(pwd)"; exit 0; fi
git pull -q --ff-only origin main
python3 tools/update_catalog.py
# Where each commentary treats each verse (docs/places, for the Obsidian plugin and the apps). Made again when the library's live build
# changed; done in a second otherwise. When it fails the files stay as they were.
PLACES="${COL_CONNECTOR:-$HOME/library-connector}/deploy/places/make.py"
if [ -f "$PLACES" ]; then nice "$HOME/library-connector/.venv/bin/python" "$PLACES" docs/places || echo "$(date '+%F %T') warning: docs/places not made again"; fi
# Counts on the home page and the Download page (works, files, sizes) and the GitHub catalog and profile count (tools/update_counts.py).
python3 -I tools/update_counts.py
if ! git diff --quiet -- src/download.html src/index.html; then python3 -I tools/build.py >/dev/null; fi
# Link-preview card: redrawn from catalog.json so its "Over N works" stays current. A new address when it changes,
# so X and other sites fetch the new picture.
NODE_PATH="$HOME/Projects/node_modules" node tools/icons.js --og >/dev/null
if ! git diff --quiet -- docs/img/og.png; then
  v=$(sha256sum docs/img/og.png | cut -c1-8); sed -i -E "s#img/og\.png\?v=[0-9a-f]+#img/og.png?v=$v#" docs/*.html
fi
mkdir -p docs/readers docs/places
git add docs/readers docs/places
if git diff HEAD --quiet -- docs/readers docs/places docs/catalog.json docs/titles.json docs/scans.json docs/writers.json docs/img/og.png docs/*.html docs/llms.txt src/download.html src/index.html; then echo "$(date '+%F %T') no change"; exit 0; fi
n=$(python3 -c "import json;print(len(json.load(open('docs/catalog.json'))['works']))")
git add docs/readers docs/places docs/catalog.json docs/titles.json docs/scans.json docs/writers.json docs/img/og.png docs/*.html docs/llms.txt src/download.html src/index.html
git commit -qm "Browse list and counts: $n works (nightly refresh)"
git push -q origin main
echo "$(date '+%F %T') published: $n works"
