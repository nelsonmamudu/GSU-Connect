#!/bin/bash
# Packs the page, its data and a checksum list of the pictures into one small file for build.sh.
# Needs the pictures from encode.py in /tmp/site/i. Usage: bash pack.sh /tmp/pack/page.tar
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); out=${1:-/tmp/pack/page.tar}
mkdir -p "$(dirname "$out")"
cp "$here"/{index.html,app.css,app.js} /tmp/site/
python3 "$here/data.py" /tmp/site/data.json | head -1
cd /tmp/site
find i -name '*.webp' | sort | xargs sha256sum > pictures.sha256
[ "$(wc -l < pictures.sha256)" -eq 9086 ]
tar --sort=name --owner=0 --group=0 --numeric-owner --mtime=2026-12-23 -cf "$out" index.html app.css app.js data.json pictures.sha256
rm pictures.sha256
ls -l "$out"; sha256sum "$out"
