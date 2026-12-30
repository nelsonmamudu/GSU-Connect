# Side-by-side website

One page that puts all 4,029 phone screens from the six apps beside the 508 GSU Connect screens, in seven columns like the comparison PDF: WhatsApp, Telegram, Threads, Instagram, X, Facebook, GSU Connect.
Live at https://gsu-connect-side-by-side.vercel.app. It lives in its own Vercel project, `gsu-connect-side-by-side`, not in the GSU Connect project.

- `topics.txt`: which groups of screens belong to each topic. Edit this to move a group.
- `rows.txt`: which screens share a row inside a topic. Matched rows come from `../pairs.txt`.
- `data.py`: reads the three files and writes `data.json`. It stops if a screen is missing or repeated in a topic.
- `encode.py`: makes the two picture sizes in `/tmp/site/i`. Needs the reference screens in `/tmp/refs`.
- `index.html`, `app.css`, `app.js`: the page.
- `pack.sh`: packs the page, its data and a checksum list of the pictures into one small file.
- `build.sh`: what Vercel runs. It gets that small file from Drive, copies the pictures from the live site and checks each one.
- `vercel.json`: Vercel settings. Search engines are told not to list the site.

To change the page: edit, run `pack.sh`, upload the pack to Drive, put its ID and checksum in `build.sh`, then deploy `build.sh` and `vercel.json`.
To try it on a computer first, run `python3 -m http.server` in `/tmp/site` after `pack.sh`.
