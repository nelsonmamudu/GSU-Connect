#!/usr/bin/env bash
# Expires uploads left under quarantine/ in the media bucket.
#
# /api/media/verify deletes the quarantine object once it has promoted or
# rejected it. An upload that is never verified, or a delete that fails, stays
# behind, and an S3 delete on B2 only hides the file: without this rule the
# hidden versions are kept (and billed) forever.
#
# Upload tokens expire after one hour, so nothing a day old can still be
# verified. B2 replaces the whole rule list on update, so existing rules for
# other prefixes are read first and sent back unchanged.
#
# Usage:
#   B2_ACCOUNT_ID=... B2_MASTER_KEY=... ./scripts/b2-apply-lifecycle.sh
#   ./scripts/b2-apply-lifecycle.sh       # prompts for the key via b2 CLI
#
# The key needs listBuckets and writeBuckets (the account master key has both).
set -euo pipefail

BUCKET="${B2_BUCKET_NAME:-gsu-connect-media}"

for tool in b2 node; do
  command -v "$tool" >/dev/null 2>&1 || {
    echo "$tool not found. Install the b2 CLI with:  pip install --upgrade b2" >&2
    exit 1
  }
done

if [ -n "${B2_ACCOUNT_ID:-}" ] && [ -n "${B2_MASTER_KEY:-}" ]; then
  b2 account authorize "$B2_ACCOUNT_ID" "$B2_MASTER_KEY" >/dev/null
else
  echo "== Authorizing with a key that has writeBuckets (master key is simplest)"
  b2 account authorize
fi

# One rule per line: every existing rule except an older quarantine/ one, then
# the quarantine/ rule. Assigned first so a failed read stops the script.
current="$(b2 bucket get "$BUCKET")"
merged="$(printf '%s' "$current" | node -e '
  const bucket = JSON.parse(require("fs").readFileSync(0, "utf8"));
  const kept = (bucket.lifecycleRules || []).filter((rule) => rule.fileNamePrefix !== "quarantine/");
  const quarantine = { fileNamePrefix: "quarantine/", daysFromUploadingToHiding: 1, daysFromHidingToDeleting: 1 };
  for (const rule of [...kept, quarantine]) console.log(JSON.stringify(rule));
')"

args=()
while IFS= read -r rule; do args+=(--lifecycle-rule "$rule"); done <<<"$merged"

echo "== Rules to apply to $BUCKET"
printf '%s\n' "$merged"
b2 bucket update "${args[@]}" "$BUCKET" >/dev/null

echo
echo "== What B2 now stores"
b2 bucket get "$BUCKET" | node -e '
  const bucket = JSON.parse(require("fs").readFileSync(0, "utf8"));
  console.log(JSON.stringify(bucket.lifecycleRules, null, 2));
'
