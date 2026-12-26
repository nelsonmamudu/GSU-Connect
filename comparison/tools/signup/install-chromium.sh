#!/bin/bash
export LD_LIBRARY_PATH=/tmp/al2023/lib FONTCONFIG_FILE=/tmp/fonts/fonts.conf FONTCONFIG_PATH=/tmp/fonts
exec /tmp/chromium --no-sandbox --disable-dev-shm-usage "$@"
