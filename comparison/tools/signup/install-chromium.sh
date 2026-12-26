#!/bin/bash
# Produce a Chromium the kit can actually drive, and record where it is.
#
#   bash comparison/tools/signup/install-chromium.sh
#
# Resolution order, first one that works wins:
#
#   1. CHROMIUM_PATH is already set and executable  — use it as-is.
#   2. Playwright's own download                     — `npx playwright install chromium`.
#      Needs https://cdn.playwright.dev, which some sandboxes block.
#   3. @sparticuz/chromium from npm                  — a Chromium built for
#      serverless Linux that unpacks its binary to /tmp/chromium and the shared
#      libraries it needs beside it. Only needs the npm registry.
#
# Whatever wins is checked with `<binary> --version` before it is written to
# .cache/chromium.json (git-ignored), which is what chromium.mjs reads.
#
# Deliberately exports no FONTCONFIG_PATH / FONTCONFIG_FILE: pointing fontconfig
# at a scratch directory hides SF Pro and renders type ~7% wide.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
CACHE="$HERE/.cache"
mkdir -p "$CACHE"

record() { # record <executablePath> [ldLibraryPath]
  node - "$1" "${2:-}" "$CACHE/chromium.json" <<'JS'
const { writeFileSync } = require('node:fs');
const [exe, ld, out] = process.argv.slice(2);
writeFileSync(out, JSON.stringify({ executablePath: exe, ldLibraryPath: ld || '' }, null, 2) + '\n');
JS
  echo "chromium: $1${2:+ (LD_LIBRARY_PATH=$2)}"
  echo "recorded in $CACHE/chromium.json"
}

check() { # check <binary> [ldLibraryPath]
  local exe="$1" ld="${2:-}"
  if [ -n "$ld" ]; then
    LD_LIBRARY_PATH="$ld" "$exe" --version
  else
    "$exe" --version
  fi
}

# 1 · an explicit binary from the caller
if [ -n "${CHROMIUM_PATH:-}" ] && [ -x "$CHROMIUM_PATH" ]; then
  check "$CHROMIUM_PATH" "${LD_LIBRARY_PATH:-}" || { echo "✗ $CHROMIUM_PATH will not start" >&2; exit 1; }
  record "$CHROMIUM_PATH" "${LD_LIBRARY_PATH:-}"
  exit 0
fi

# 2 · the repo's Playwright Chromium
cd "$REPO"
PW_EXE="$(node -e "const{createRequire}=require('module');const r=createRequire('$REPO/package.json');process.stdout.write(r('playwright-core').chromium.executablePath())" 2>/dev/null || true)"
if [ -n "${PW_EXE:-}" ] && [ -x "$PW_EXE" ]; then
  check "$PW_EXE" && record "$PW_EXE"
  exit 0
fi

echo "→ no Playwright Chromium yet; asking Playwright for one (needs cdn.playwright.dev)"
if npx --yes playwright@1.65.1 install chromium >/dev/null 2>&1; then
  PW_EXE="$(node -e "const{createRequire}=require('module');const r=createRequire('$REPO/package.json');process.stdout.write(r('playwright-core').chromium.executablePath())" 2>/dev/null || true)"
  if [ -n "${PW_EXE:-}" ] && [ -x "$PW_EXE" ]; then
    check "$PW_EXE" && record "$PW_EXE"
    exit 0
  fi
fi
echo "→ Playwright's download did not land; falling back to @sparticuz/chromium from npm"

# 3 · @sparticuz/chromium: binary unpacks to /tmp/chromium, libraries to /tmp/al2023
SPARTICUZ="$(mktemp -d)"
trap 'rm -rf "$SPARTICUZ"' EXIT
printf '{"name":"kit-chromium","private":true,"version":"0.0.0"}\n' > "$SPARTICUZ/package.json"
if ! npm install --silent --no-audit --no-fund --prefix "$SPARTICUZ" @sparticuz/chromium@158.0.1 >/dev/null 2>&1; then
  echo "✗ npm could not install @sparticuz/chromium (needs registry.npmjs.org)." >&2
  echo "  Set CHROMIUM_PATH=/path/to/chrome and re-run if you already have one." >&2
  exit 1
fi
# The package is ESM-only and its "exports" map does not apply to a directory
# path, so resolve the built entry, then ask it where its binary is.
SP_EXE="$(node --input-type=module -e "
const m = await import('$SPARTICUZ/node_modules/@sparticuz/chromium/build/index.js');
process.stdout.write(await m.default.executablePath());
" 2>/dev/null || true)"
if [ -z "${SP_EXE:-}" ] || [ ! -x "$SP_EXE" ]; then
  echo "✗ @sparticuz/chromium installed but produced no binary. Set CHROMIUM_PATH and re-run." >&2
  exit 1
fi

# This build is linked against libnspr/libnss it keeps outside the archive: the
# binary fails with "libnspr4.so: cannot open shared object file" until the
# loader is pointed at them.
SP_LD=""
for d in /tmp/al2023/lib /tmp/al2023 /tmp/*/lib; do
  if [ -e "$d/libnspr4.so" ]; then SP_LD="$d"; break; fi
done
if [ -z "$SP_LD" ]; then
  echo "✗ $SP_EXE needs libnspr4.so and no library directory was unpacked." >&2
  exit 1
fi
check "$SP_EXE" "$SP_LD" || { echo "✗ $SP_EXE will not start with $SP_LD" >&2; exit 1; }
record "$SP_EXE" "$SP_LD"
