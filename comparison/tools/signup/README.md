# Chapter 02 capture kit — handover

## Status at handover (2026-12-26)

**Use this branch: `arena/60864f85-gsu-connect`.** It carries the kit *and* the
current Chapter 02 work (redesigned `SignupFlow.tsx`, the rebuilt captures and
sheets, the rewritten notes). `arena/faaee4d2-gsu-connect` has the kit but the
pre-redesign tree — 1,176 lines of `SignupFlow.tsx` and every 375/320 capture
differ from what the shipped PDF shows.

**Shipped.** Drive PDF `1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS` is **version 122**,
31,741,017 B, md5 `cd76ebc112050ef10ece7f398ac17c1d` (Drive's own checksum
matched). Pages 18–27 are rows 15–24, one row per page. All ten notes were
rewritten from the new captures *before* the build and verified by text
extraction after it: the old "three-line glass card" line is gone from all ten.
That rewrite is commit `aa5e21a`. **The notes for 15–24 are not stale in the
PDF** — they are only stale in `build.py` on the parent branch above.

**Open, in the order to take it:**

1. **Capture ten, read ten.** No new code first. Rows 22–24 were changed in code
   and have never been looked at since.
2. **Row 17 sits ~100 px high** against its design frame (page 20 of the PDF).
3. **320 overflows the pinned foot.** The content column escapes underneath the
   CTA: at 320×640 the role cards run to y≈740 while the foot is at y≈564, and
   the four 320 panels on each of pages 18–27 show it. The fix belongs in
   `Screen`'s height chain, then re-capture → re-sheet → re-print.
4. **The loop below does not close yet** — see "Known gaps" before trusting it.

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

## Known gaps in this kit (measured 2026-12-26)

The scripts transfer; the runtime they depend on is still `/tmp`-only, and the
bootstrap above does not create it.

- **`install-chromium.sh` is a launcher, not an installer.** It `exec`s
  `/tmp/chromium` with `LD_LIBRARY_PATH=/tmp/al2023/lib`. Nothing in the repo
  produces either path, so on a fresh sandbox the third bootstrap line fails.
  It exists in the session that wrote this only because an earlier session
  installed it (`@sparticuz/chromium@158.0.1`, libs unpacked to `/tmp/al2023`).
- **The scripts import `/tmp/browser-tools/node_modules/playwright-core`**, a
  path nothing creates. `playwright-core` *is* a repo devDependency, so import
  it from the repo instead:
  `createRequire('/home/user/GSU-Connect/package.json')('playwright-core')`.
  As committed, `shot-signup.mjs` and `design2.mjs` both fail on import.
- **Nothing produces the thumbs `build.py` actually reads.** It wants
  `/tmp/cmp/thumbs/<design-id>.jpg` (200 px) and `/tmp/cmp/athumbs` (lines
  38–39); `design2.mjs` writes 780×1688 PNGs to `/tmp/ck/sg/design/`. With
  `dump.json` restored but no thumbs, `build.py` **exits 0 in 0.3 s and emits 61
  images for 667 design rows and 508 app screens** — every design panel silently
  missing, because `fig()` returns an empty string when a path does not exist.
  Adding exactly one thumb took the count 61 → 62. Missing thumbs should be a
  hard error.
- `batch-signup1.sh` shells out to `/tmp/ck/shot-signup.mjs`, not to the copy
  beside it, and writes to `/tmp/ck/sg/`.
- The launcher exports `FONTCONFIG_PATH=/tmp/fonts`; the earlier session's notes
  record that this hides SF Pro and renders type ~7 % wide. Captures should
  carry `LD_LIBRARY_PATH` only.
- `dump.json` itself is good: 22 flows, 667 screens, ids `applock-offer` …
  `su-staff-email-expired`, and `build.py` consumes it in 0.28 s.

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
