#!/bin/bash
# Launcher for a sandbox Chromium. Set CHROMIUM_BIN and (if the build needs them)
# CHROMIUM_LD_LIBRARY_PATH / FONTCONFIG_FILE before running the capture scripts.
BIN="${CHROMIUM_BIN:-/tmp/chromium}"
export LD_LIBRARY_PATH="${CHROMIUM_LD_LIBRARY_PATH:-/tmp/al2023/lib}${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export FONTCONFIG_FILE="${FONTCONFIG_FILE:-/tmp/fonts/fonts.conf}"
export FONTCONFIG_PATH="${FONTCONFIG_PATH:-/tmp/fonts}"
exec "$BIN" --no-sandbox --disable-dev-shm-usage "$@"
