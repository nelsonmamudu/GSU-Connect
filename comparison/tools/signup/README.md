# Chapter 02 capture kit — handover

Everything needed to rebuild the sign-up / App Lock comparison for rows 15–24
(or any other row) from scratch in a fresh session. The workspace and the branch
survive between sessions; `/tmp` does not, which is why the kit lives here now.

## What persists and what does not

| Carries over | Does not carry over |
| --- | --- |
| The git branch `arena/faaee4d2-gsu-connect` and every commit | Session memory / conversation |
| `src/`, `comparison/`, this folder | `/tmp` — chromum, the running dev server, the design renderer, old shots |
| The Drive PDF (`1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS`) | Anything that was only in `/tmp/ck` before this folder existed |
| `install-chromium.sh`, `dump.json` (now here) | |

## Bootstrap in a new session

```bash
cd /home/user/GSU-Connect
git checkout arena/faaee4d2-gsu-connect && git pull
npm ci
bash comparison/tools/signup/install-chromium.sh          # /tmp/chromium
npm run dev -- --port 3002                                # the app
```

Design frames come from the atlas dump, not from anywhere else:

```bash
cd comparison/tools/signup/renderer && npm i && npx vite --port 3111 --host 0.0.0.0
# then, per design id:
node ../design2.mjs <designId> <out.png>     # 780x1688 @2 — see the file for the URL
```

`dump.json` is the parsed atlas: `flows` (22) and `screens` (667). Ids for rows
15–56 are `applock-offer` … `su-staff-email-expired`; rows 25–34 are
`su-graduate, su-id, su-id-format, su-id-exists, su-details, su-photo-sheet,
su-dept-list, su-level-list, su-handle-taken, su-email`.

## Capture, then compare

```bash
bash comparison/tools/signup/batch-signup1.sh            # 10 rows x 375/320 x light/dark
python3 comparison/tools/signup/sheet.py <design.png> \
  <375.png> <375-dark.png> <320.png> <320-dark.png> <sheet.png>
```

Copy the four shots into `comparison/design-vs-app/signup/app/<row>-<designId>{,-375,-375-dark,-320,-320-dark}.png`,
then open the sheet and read it against the design panel — every row, every time.
The batch script writes to `/tmp/ck/sg/`; adjust the paths at the top if `/tmp`
has moved on.

## Publish

```bash
python3 comparison/design-vs-app/build.py /tmp/s.html
node comparison/design-vs-app/build.mjs /tmp/s.html /tmp/s.pdf
md5sum /tmp/s.pdf
```

Rewrite the row's `CURATED` note in `build.py` **from the new capture** before
building, and verify the string actually changed (`grep -c` on a phrase you
inserted) — a silently stale note is the mistake that has shipped twice.

Then update the Drive file in place with the `google_drive` connector:
`update_file`, `file_id 1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS`,
`file_path /tmp/s.pdf`, `name "Design against the app.pdf"`,
`upload_type resumable`, `supports_all_drives true`. Never create a new file.
The response's `version` / `md5_checksum` is the proof the upload landed.

## Standing rules for this chapter

- One real state per screen; no design leaks; liquid glass only where drawn.
- Design values stay (30 px titles, 18 px radii, 100 px Face ID mark). Reclaim
  bytes by removing genuinely unused CSS, never by shrinking the design and never
  by raising a budget ceiling.
- Chapter 02 shapes/icons live inside `src/components/auth/SignupFlow.tsx` (its
  lazy chunk) — adding them to `src/components/system/icons/index.tsx` pushes
  first load over 200 KB. Confirmed, do not retry.
- Budgets: first-load 204,800 B, stylesheet 43,008 B (gzip). Measure with
  `node scripts/check-bundle-budget.mjs` after `npm run build`.
