#!/bin/bash
# Ten Chapter 02 rows x 375/320 x light/dark, from the shot script beside this file.
#
#   bash comparison/tools/signup/batch-signup1.sh
#
# Needs the app dev server on http://127.0.0.1:3002/ and a Chromium installed by
# install-chromium.sh. Shots land in /tmp/ck/sg; sheet.py pairs them with the
# design frames and writes the 5-up sheet.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="${OUT:-/tmp/ck/sg}"
mkdir -p "$OUT"
run() { node "$HERE/shot-signup.mjs" "$1" "$2" "$4" "$3" >/dev/null 2>&1; }
for pair in "15:faceid-offer" "16:faceid-why" "17:locked" "18:forgot" "19:reset-sent" "20:new-password" "21:role" "22:role-lecturer" "23:role-staff" "24:role-applicant"; do
  n=${pair%%:*}; s=${pair##*:}
  for w in 375 320; do
    run "$s" "$OUT/$n-$s-$w.png" "$w" light
    run "$s" "$OUT/$n-$s-$w-dark.png" "$w" dark
  done
  echo "shot $n $s"
done
echo "40 shots in $OUT"
