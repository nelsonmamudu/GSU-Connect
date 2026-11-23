#!/usr/bin/env bash
# Applies the B2 bucket CORS rules that direct browser PUT uploads need.
#
# Without them every presigned PUT fails in the browser at the preflight step:
#   OPTIONS https://s3.us-west-004.backblazeb2.com/gsu-connect-media/<key>
#   -> 403 <Code>AccessDenied</Code>
#      <Message>This CORS request is not allowed. See documentation on setting
#      CORS rules.</Message>
# The browser then reports only "Failed to load resource" / a TypeError, and the
# app shows its generic upload copy, so the failure is easy to misread as an
# auth or key problem.
#
# Usage:
#   B2_ACCOUNT_ID=... B2_MASTER_KEY=... ./scripts/b2-apply-cors.sh
#   ./scripts/b2-apply-cors.sh            # prompts for the key via b2 CLI
#
# The key must be able to WRITE BUCKET SETTINGS (`writeBuckets`). The
# read/write media keys used by the app cannot do this: use the account master
# key, or an application key explicitly granted writeBuckets on this bucket.
set -euo pipefail

BUCKET="${B2_BUCKET_NAME:-gsu-connect-media}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RULES="$ROOT/cloudflare/media-worker/cors-rules.json"

command -v b2 >/dev/null 2>&1 || {
  echo "b2 CLI not found. Install it:  pip install --upgrade b2   (or: brew install b2-tools)" >&2
  exit 1
}
[ -f "$RULES" ] || { echo "Missing CORS rules file: $RULES" >&2; exit 1; }

echo "== CORS rules to apply ($RULES)"
cat "$RULES"
echo

if [ -n "${B2_ACCOUNT_ID:-}" ] && [ -n "${B2_MASTER_KEY:-}" ]; then
  b2 account authorize "$B2_ACCOUNT_ID" "$B2_MASTER_KEY" >/dev/null
else
  echo "== Authorizing with a key that has writeBuckets (master key is simplest)"
  b2 account authorize
fi

echo "== Updating $BUCKET (bucket stays private)"
b2 bucket update --cors-rules "$(cat "$RULES")" "$BUCKET" allPrivate

echo
echo "== Verifying what B2 now stores"
b2 bucket get "$BUCKET" | grep -A 40 '"corsRules"' || b2 bucket get "$BUCKET"

echo
echo "== Preflight check from this machine"
for origin in https://gsuconnect.com https://gsu-connect.vercel.app; do
  code=$(curl -sS -o /dev/null -D /tmp/b2cors.h -w '%{http_code}' -X OPTIONS \
    "https://s3.us-west-004.backblazeb2.com/$BUCKET/cors-probe.txt" \
    -H "Origin: $origin" \
    -H 'Access-Control-Request-Method: PUT' \
    -H 'Access-Control-Request-Headers: content-type' || echo 000)
  acao=$(tr -d '\r' < /tmp/b2cors.h | awk -F': ' 'tolower($1)=="access-control-allow-origin"{print $2}')
  echo "   $origin -> $code  Access-Control-Allow-Origin: ${acao:-<none>}"
  [ "$code" = "200" ] || echo "   !! expected 200; CORS is still not covering this origin"
done
