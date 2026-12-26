#!/bin/bash
# Runs on Vercel. Gets the page from one small pack (made by pack.sh, uploaded to Drive) and the pictures
# from the site that is already live, then checks every picture against the pack's checksum list.
# If the live site is gone, make the pictures again with encode.py and send them in packs of their own.
set -euo pipefail
mkdir -p public
curl -fsSL --retry 5 --retry-delay 4 --retry-all-errors -o /tmp/page.tar "https://drive.usercontent.google.com/download?id=1qp9UbURfMVHOCI4gYkdGSyTAfk4Nixfp&export=download&confirm=t"
echo "6a4878de4ee1dd35f392e10aadb1801151c4edaee205b76d7d4139b9128623ce  /tmp/page.tar" | sha256sum -c -
tar -xf /tmp/page.tar -C public
mv public/pictures.sha256 /tmp/
awk '{print "url = \"https://gsu-connect-side-by-side.vercel.app/" $2 "\"\noutput = \"public/" $2 "\""}' /tmp/pictures.sha256 > /tmp/list
curl -fsS --parallel --parallel-max 50 --create-dirs --retry 5 --retry-delay 2 --retry-all-errors --config /tmp/list
(cd public && sha256sum --quiet -c /tmp/pictures.sha256)
echo "pictures checked: $(find public/i -name '*.webp' | wc -l)"
printf 'User-agent: *\nDisallow: /\n' > public/robots.txt
