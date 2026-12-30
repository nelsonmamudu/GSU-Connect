#!/bin/bash
# Launch the Chromium that comparison/design-vs-app/build.mjs prints the PDF with.
#
#   bash comparison/tools/signup/chrome-launch.sh --version
#
# build.mjs calls this when CHROMIUM_PATH is not set, and falls back to a system
# Chrome after it. Exists because a bare /tmp/chromium built for serverless Linux
# dies with "libnspr4.so: cannot open shared object file": the binary needs its
# libraries on the loader path, and only a wrapper can set that before exec.
#
# What it sets:
#   LD_LIBRARY_PATH   the unpacked libraries beside the binary (install-chromium.sh
#                     unpacks them to /tmp/al2023/lib and records the path in
#                     .cache/chromium.json)
#   It does NOT set FONTCONFIG_PATH / FONTCONFIG_FILE. Pointing fontconfig at a
#   scratch directory hides the system fonts — the app captures then render type
#   ~7% wide, and the PDF's fallback text changes shape. The PDF is printed with
#   the host's real fonts on purpose.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CACHE="$HERE/.cache/chromium.json"

exe="${CHROMIUM_PATH:-}"
ld="${LD_LIBRARY_PATH:-}"

if [ -z "$exe" ] && [ -f "$CACHE" ]; then
  exe="$(node -e "try{process.stdout.write(JSON.parse(require('fs').readFileSync('$CACHE','utf8')).executablePath||'')}catch{}" 2>/dev/null || true)"
  ld="$(node -e "try{process.stdout.write(JSON.parse(require('fs').readFileSync('$CACHE','utf8')).ldLibraryPath||'')}catch{}" 2>/dev/null || true)"
fi

# No recorded browser: take the first one on the box.
if [ -z "$exe" ]; then
  for candidate in /tmp/chromium /usr/bin/google-chrome /usr/bin/chromium /usr/bin/chromium-browser; do
    if [ -x "$candidate" ]; then exe="$candidate"; break; fi
  done
fi

if [ -z "$exe" ] || [ ! -x "$exe" ]; then
  echo "chrome-launch.sh: no Chromium found. Run bash comparison/tools/signup/install-chromium.sh, or set CHROMIUM_PATH." >&2
  exit 1
fi

# The serverless build keeps libnspr/libnss outside its own directory.
if [ -z "$ld" ]; then
  for dir in /tmp/al2023/lib /tmp/al2023; do
    if [ -e "$dir/libnspr4.so" ]; then ld="$dir"; break; fi
  done
fi
if [ -n "$ld" ]; then export LD_LIBRARY_PATH="$ld"; fi

exec "$exe" --no-sandbox --disable-dev-shm-usage "$@"
