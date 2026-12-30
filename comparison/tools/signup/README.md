# Chapter 02 capture kit — handover

## Status at handover (2026-12-26, `4ae1c36c`)

**Use this branch: `arena/60864f85-gsu-connect`.** It carries the kit, Chapters
01–04's shipped rows, the redesigned sign-up flow and the harness fixes that make
`npm run test:gates` green. Nothing else is needed — do not check out another
branch.

**Rows 1–34 are done, captured and noted** (through `su-terms`). Drive PDF
`1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS` is **version 145** and matches them.

**First load: 153.2 KB plain, 199.9 KB with an env build, ceiling 200.0 KB.** The
`?screen=` door for rows 1–14 is a *static* module on purpose: as a lazy chunk it
made the bundler hoist `LaunchFlow` and `GuestScreens` into chunks the entry
preloaded, and the first load went to 201.8 KB. Anything a door adds must already
be in the first-load graph, or the budget check fails the build. Do not raise
either ceiling.

**Next, in order:**

1. **Rows 35–60** (`su-proof` … `acct-expired`): 26 screens, the rest of Chapter
   02. Append them to `ROWS` in `batch-rows.mjs`; never renumber shipped rows.
2. **Chapters 03–22** (≈600 rows, 20 chapters) are unbuilt or unstarted; each
   chapter is its own pass over `comparison/design-vs-app/<chapter>/`.
3. **The design renderer is now self-contained.** `renderer/src/` is committed, so
   any of the 667 frames renders from the repo (verified on `chats-list`,
   `campus-today`, `home-foryou`). `build.py` reads the repo's `dump.json`, so no
   `/tmp` state is needed for a PDF rebuild either.

## What persists and what does not

| Carries over | Does not carry over |
| --- | --- |
| The git branch `arena/60864f85-gsu-connect` and every commit | Session memory / conversation |
| `src/`, `comparison/`, this folder | `/tmp` — Chromium, the running dev server, the design renderer, old shots |
| The Drive PDF (`1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS`) | Anything that is only in `/tmp` |
| `install-chromium.sh` (rebuilds the browser), `dump.json` | `comparison/tools/signup/.cache/` (git-ignored, per-machine) |

## Bootstrap in a new session

```bash
cd /home/user/GSU-Connect
git checkout arena/60864f85-gsu-connect && git pull
npm ci
bash comparison/tools/signup/install-chromium.sh          # browser + .cache/chromium.json
npm run dev -- --port 3002                                # the app
```

`install-chromium.sh` resolves a browser in three steps and records the winner:
an existing `CHROMIUM_PATH`, then Playwright's own download (`npx playwright
install chromium`, needs `cdn.playwright.dev`), then `@sparticuz/chromium` from
npm (needs only `registry.npmjs.org`; unpacks to `/tmp/chromium` with its
libraries in `/tmp/al2023/lib`). It verifies `<binary> --version` and writes
`comparison/tools/signup/.cache/chromium.json`; `chromium.mjs` reads that file,
so no script needs a path baked in and none of them touch `FONTCONFIG_PATH`
(pointing fontconfig at a scratch dir hides SF Pro and renders type ~7% wide).

Design frames come from the atlas dump, not from anywhere else:

```bash
cd comparison/tools/signup/renderer && npm i && npx vite --port 3111 --host 0.0.0.0
# then, per design id (writes $DESIGN_OUT, default /tmp/ck/sg/design):
node comparison/tools/signup/design2.mjs applock-offer su-role
DESIGN_DARK=1 node comparison/tools/signup/design2.mjs applock-offer su-role   # Device dark
```

`dump.json` is the parsed atlas: `flows` (22) and `screens` (667). Ids for rows
15–56 are `applock-offer` … `su-staff-email-expired`.

## Capture, then compare

```bash
bash comparison/tools/signup/batch-signup1.sh            # 10 rows x 375/320 x light/dark
python3 comparison/tools/signup/sheet.py <design.png> <design-dark.png> \
  <375.png> <375-dark.png> <320.png> <320-dark.png> <sheet.png>
```

Copy the four shots into `comparison/design-vs-app/signup/app/<row>-<designId>{,-375,-375-dark,-320,-320-dark}.png`,
then open the sheet and read it against the design panel — every row, every
time. Shots go to `$OUT` (default `/tmp/ck/sg`); the batch calls the
`shot-signup.mjs` beside it, never a `/tmp` copy.

Design thumbnails for the PDF come from the frames, in one step:

```bash
python3 comparison/tools/signup/thumbs.py                # → /tmp/cmp/thumbs/<design-id>.jpg, 200 px
python3 comparison/tools/signup/thumbs.py --design-dir /tmp/ck/sg/design   # a full render
```

The committed frames are named `<row>-<design-id>.png`; `thumbs.py` drops the
row prefix so the file lands under the atlas id `build.py` looks up.

## Publish

```bash
python3 comparison/design-vs-app/build.py /tmp/s.html
node comparison/design-vs-app/build.mjs /tmp/s.html /tmp/s.pdf
md5sum /tmp/s.pdf
```

`build.py` now **fails** (exit 1, nothing written) when any design thumb is
missing, naming the first few and the command that produces them. It used to
return `''` and ship a document whose left half was silently absent — 61 figures
for 667 rows, with exit 0.

Rewrite the row's `CURATED` note in `build.py` **from the new capture** before
building, and verify the string actually changed (`grep -c` on a phrase you
inserted) — a silently stale note is the mistake that has shipped twice.

Then update the Drive file in place with the `google_drive` connector:
`update_file`, `file_id 1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS`,
`file_path /tmp/s.pdf`, `name "Design against the app.pdf"`,
`upload_type resumable`, `supports_all_drives true`. Never create a new file.
The response's `version` / `md5_checksum` is the proof the upload landed.

## Known gaps in this kit (measured 2026-12-26)

Closed this session:

- **`playwright-core` now comes from the repo**, via
  `chromium.mjs` (`createRequire(<repo>/package.json)`). No `/tmp/browser-tools`
  import is left, and both scripts run end-to-end against the dev server.
- **`install-chromium.sh` installs** instead of launching a `/tmp` path. In this
  sandbox Playwright's CDN is blocked, so it took the npm fallback, produced
  `/tmp/chromium` (Chromium 158.0.8127.0) with `/tmp/al2023/lib`, verified it and
  recorded it in `.cache/chromium.json`.
- **No `FONTCONFIG_PATH` anywhere.** Captures taken through the kit are
  pixel-identical to the committed PNGs, which is the check that SF Pro is the
  font in play.
- **Thumbs are produced** by `thumbs.py` (200 px JPEGs), and `build.py` refuses
  to build without them.
- **`batch-signup1.sh`** calls the script beside it and takes `OUT`.
- **The design renderer runs from the repo.** `renderer/src/` (atlas screens, kit,
  CSS, images — 1.8 MB) plus `renderer/vite.config.ts` and
  `renderer/package-lock.json` are committed, so `cd renderer && npm ci &&
  npx vite --port 3111` serves `shot.html?id=<design-id>` for all 667 screens and
  `design2.mjs` writes the frame. Before this, every session discovered the same
  dead end: the imports `shot.tsx` needs were not in the tree. Without the vite
  config a frame still renders — unstyled, no tailwind — which is the failure mode
  to check first if a frame looks like plain HTML.
- **`build.py` reads `comparison/tools/signup/dump.json`** (identical to the
  `/tmp/fin/dump.json` it used to need: 667 screens, 22 flows, same ids and
  titles), with `/tmp` kept only as a fallback.

Still open:

- App thumbnails for the PDF (`/tmp/cmp/athumbs`) come from
  `comparison/phone-7way/manifest.json` + `comparison/phone-7way/shots`; that
  pipeline is unchanged and still expects its own shot run.

## Known snags in a fresh session

Read these before the first capture; each one cost a build.

- **`build.mjs` no longer needs `/tmp`.** It resolves `playwright-core` from the
  repo (`package.json`), then `package-lock.json`, then `/tmp/browser-tools` as a
  last resort (`PLAYWRIGHT_CORE_PATH` overrides). The browser comes from
  `CHROMIUM_PATH`, else `chrome-launch.sh` in this folder, else `/tmp/chrome.sh`,
  else the system Chrome, else Playwright's own build. With no env at all it
  rebuilt the 261-page PDF at the same byte size; only the PDF's creation
  metadata differs, so **compare rebuilds by extracted text, not `md5sum`**.
- **`chrome-launch.sh`** is the wrapper to use: it finds the browser, reads
  `.cache/chromium.json`, and sets `LD_LIBRARY_PATH` for the `al2023` libs. It
  deliberately does **not** set `FONTCONFIG_*` — a font-config path makes type
  render ~7 % wide.
- **Budget checks need `BUNDLE_BUDGET_MODE=plain`.** A plain `npm run build`
  leaves artifacts the checker misreads as over the ceiling; with the mode set
  the CSS is 0.3 KB under. Both hard ceilings pass either way — never raise one.
- **320 px has no design frame.** Every design panel is a 375 render (the atlas
  frames are 393×852), so judge 320 only by zero clipping/overflow against its
  own 375 capture. This is inherent to the source, not a bug.
- **Row 17's lock is 76×72 against a 72 design.** Accepted as cosmetic.
- **Reading a >25 MB PDF back out of Drive**: `read_file_text` refuses it. Use
  `download_file` (returns the file into the workspace), then `pdftotext` or
  PyMuPDF on that copy. That is how the uploaded build was proved, byte for byte
  (`md5` matched, notes on pp. 18–27). Do not commit the downloaded copy.
- **The design frames are 2× and sit 10 px right inside their own bezel.**
  `signup/design/*.png` are 780×1688 = 390×844 at 2×, with the device frame drawn
  inside the canvas: a design pixel is half a CSS pixel, the content edge measures
  30 px where the app pads 30 (20 + the 10 px bezel), and the drawn right end of a
  field or button lands at x 380 with 10 px to cut. So read left margins, ink
  widths and vertical rhythm off the frames — never the right margin, which is the
  crop, and never the frame's width as a screen width.
- **667 design thumbs can be re-extracted from a previous build** of
  `comparison/design-vs-app/design-vs-app.pdf` when `/tmp/cmp/thumbs` is empty:
  each page's caption `N · title` sits directly above its image. That recovered
  667/667 thumbs with no placeholders when the atlas source was unavailable.

## Standing rules for this chapter

- One real state per screen; no design leaks; liquid glass only where drawn.
- Secondary ink is the app's `--ink-2` (#5F6367) where the design prints #86868B — labels,
  helper and subtitle lines alike — kept darker for contrast. It is the chapter's one
  deliberate colour departure and every Chapter 02 row note repeats that sentence.
- Design values stay (30 px titles, 18 px radii, 100 px Face ID mark). Reclaim
  bytes by removing genuinely unused CSS, never by shrinking the design and never
  by raising a budget ceiling.
- Chapter 02 shapes/icons live inside `src/components/auth/SignupFlow.tsx` (its
  lazy chunk) — adding them to `src/components/system/icons/index.tsx` pushes
  first load over 200 KB. Confirmed, do not retry.
- Budgets: first-load 204,800 B, stylesheet 43,008 B (gzip). Measure with
  `node scripts/check-bundle-budget.mjs` after `npm run build`; the plain local
  build is 204,454 B / 42,989 B, so both ceilings are within a few hundred
  bytes — measure before adding anything.

## Re-shooting a row after a global style change

```bash
OUT=/tmp/ck/rc1 node comparison/tools/signup/batch-rows.mjs 6 7 8   # copies itself into the chapter's app/
python3 comparison/tools/signup/rebuild_sheets.py --base 8d6d7fb    # which sheets would move, per chapter
python3 comparison/tools/signup/rebuild_sheets.py --base 8d6d7fb --write
python3 comparison/tools/signup/splice.py selftest 8d6d7fb          # design panels never move
```

`rebuild_sheets.py` only touches a sheet when one of its four captures differs from the
reference commit, and `splice.py` composes the new sheet out of the old sheet's two design
panels and the new captures, so a re-shoot cannot alter the design side of a comparison.
