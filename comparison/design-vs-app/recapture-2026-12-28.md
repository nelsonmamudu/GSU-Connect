# Book-wide re-capture after the font-stack fix — 2026-12-28

Round 32 fixed a defect that was in the app the whole time: `--font-sans` and
`--font-display` listed `Inter` — a face this app has never shipped — ahead of the
self-hosted `Instrument Sans`, so everywhere the platform default existed the app printed
that instead of its own face. The fix is `8d6d7fb`; the captures in this book were shot
before it, so the book was still showing the wrong face on every app panel.

This pass re-shot what the repo's capture doors can actually reach, rebuilt the sheets,
reprinted the PDF, updated the PDF on Drive in place, and re-cut the side-by-side site's
app tiles. Everything below is a measured artifact, and what could **not** be re-shot is
listed with the reason instead of being approximated.

## Root cause, re-measured on the running app

`/tmp/ck/facecheck.mjs` against `http://127.0.0.1:3020/?screen=signin` (390 × 844 @ 2):

| probe | value |
|---|---|
| computed family on the heading | `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Instrument Sans", "Segoe UI", system-ui, sans-serif` |
| `@font-face` rules actually loaded | `Instrument Sans 400 700 normal` — one family, no Inter |
| heading | 32 px / 700 |

`"Instrument Sans"` now sits ahead of `system-ui`, and the only face the document loads is
the brand face.

## What the book contains

`build.py` emits **667 rows**, of which **214 carry an app panel** (paired) and 94 are
flagged. The 214 paired rows split by where their app image comes from:

| door | rows | what it is |
|---|---|---|
| `comparison/tools/signup/batch-rows.mjs` | 1–56 | splash, onboarding, auth (6–14), sign-up (15–56) |
| `comparison/tools/setup/batch-setup.mjs` | 57–73 | fill-my-feed, permissions, Home tabs |
| `comparison/tools/feed/batch-feed.mjs` | 74–113 | feed gestures, sheets, post states |
| — none — | 15 rows | check-in / attendance (ids `checkin-*`, `attendance-*`, `lect-*`, `roster-*`) |
| — none — | 99 rows | chapters 07–25, whose panel is a phone-7way walkthrough shot |

## Re-shot in this pass

Rows 5–113 through the doors above, 375 and 320, light and dark. `batch-rows` reports
`✓ 51 rows, 51 distinct 375-light captures` for 6–56 and `✓ 1 rows` for row 5,
`batch-setup` reports `✓ 17 rows, 17 distinct 375-light captures`, `batch-feed` reports
`✓ 28 rows, 26 distinct 375-light captures` (the two uncounted are row 89's second plate,
`89-deal-page`, which shares row 89's state).

Row 110 (`feed-order`) and row 89's light pass both failed on their first attempt — row 110
on its own state guard, `✗ row 110 110-order 320 dark: Error: Top is not the default the
Book asks for` — and succeeded on an isolated re-run (`node comparison/tools/feed/batch-feed.mjs 89 110`).
Nothing was copied for a failed pass: `rebuild_sheets.py` only splices a sheet when one of
the four captures differs from its committed bytes.

| measure | count |
|---|---|
| paired rows the doors could reach | 100 of 214 (96 this pass + rows 1–4 in round 32) |
| app capture files replaced since `8d6d7fb` | **408** — auth 36, signup 168, setup 48, home 152, launch 4 |
| app capture files left identical | 75 (itemised below) |
| sheets rebuilt | **102** (signup 42, home 38, setup 12, auth 9, launch 1) |
| sheets left unchanged | 9 — launch 1–4 (already post-fix), `6-guest-home`/`7-guest-gate` in `launch/app` (duplicates of chapter 02's), `68-refused-location`/`68-refused-photos` (not referenced by the book), `checkin/381` (no quad) |
| design panels changed | **0** — in all 102 rebuilt sheets the two design panels are pixel-identical to their `8d6d7fb` bytes |
| median pixels differing, old vs new 375-light | 5.6 % across the 101 re-shot captures |

Sheets were re-composed by `comparison/tools/signup/splice.py`, which lifts the two design
panels out of the committed sheet pixel for pixel and re-lays the new captures with
`sheet.py`'s own geometry. `python3 comparison/tools/signup/splice.py selftest 8d6d7fb`
reproduces **100 of 110** sheets byte-for-byte from their committed inputs; the 10 that do
not match are home rows whose committed sheet predates the captures it embeds — an existing
drift, not something this pass introduced, and it is now resolved because the sheets carry
the captures that are on disk.

## One naming reconciliation, said out loud

The book's row `home-following` embeds `home/app/71-connections-*`, which no door writes:
the doors write `71-following-*` for the same tab. The two old files are both the Connections
tab and differ in data (`8d6d7fb` copies differ by mean 58.6 per channel — the older capture
was taken before the feed was seeded). This pass copied the freshly-shot
`71-following-{375,375-dark,320,320-dark}.png` over the `71-connections-*` names so the row,
its sheet and its tiles all show the current app, and the panel is the same screen state.
`71-following-*` is kept as shot by the door.

## Not re-capturable here, and why

114 of the 214 app panels were left exactly as they are. No stand-in, no design sheet,
no resized copy:

1. **99 rows in chapters 07–25** (`legal-privacy`, `post-detail`, `gists-mine`, …). Their
   app panel is `comparison/phone-7way/shots/<id>.jpg` — a frame from the phone-7way
   walkthrough harness (`comparison/phone-7way/capture/01-entry.mjs` … `08-staff.mjs`).
   That harness numbers its shots positionally (`A-004`, `C-024`) and rewrites
   `comparison/phone-7way/manifest.json` as it goes, so a re-run renumbers every shot and
   silently re-points all 99 tiles at different screens; it also feeds a different PDF
   (`GSU-Connect-Phone-Comparison.pdf`), and those shots have no dark variant. Re-capturing
   them needs a verification pass over the whole 508-shot walk, which is its own round.
2. **15 check-in / attendance rows** (`checkin-states`, `checkin-why`, `attendance-mine`,
   `lect-class-pick`, `roster-flagged`, `attendance-export`, `checkin-success`,
   `checkin-wrong`, `checkin-gps`, `checkin-lecturer-start`, `checkin-lecturer-code`,
   `checkin-end-confirm`, `checkin-roster`, `checkin-projector`, `checkin-summary`). Their
   panel is `comparison/design-vs-app/checkin/app/38*.png` — one atlas-numbered frame each,
   no 375/320 or light/dark quad. `checkin/README.md` records that they were captured with
   `/tmp/shot-checkin.mjs` and `/tmp/shot383-flag.mjs`, which were scratch files and are not
   in the repository, so there is nothing to re-run. The fix is to author
   `comparison/tools/checkin/batch-checkin.mjs` against the mocked backend; until then these
   panels still show the pre-fix face.
3. **The 2.6 % face residual** stays as round 32 accepted it: the app's Instrument Sans
   measures 536.0 px for the test string where the design's Inter measures 550.0 px. They are
   different faces by decision — one self-hosted sans, and Inter is not registered.
4. **Deliberate exceptions kept**: rows 1–4 were not touched, so the clean stacked `onb-2`
   and the cap mark on `splash` remain as approved, and their site tiles remain the ones that
   landed in site `61b2aa5`.

## Artifacts

| artifact | value |
|---|---|
| book HTML | `python3 comparison/design-vs-app/build.py /tmp/ck/dv4.html` → `rows 667 paired 214 flagged 94` |
| PDF | `comparison/design-vs-app/design-vs-app.pdf` — 311 pages, 860 embedded images, 74,444,453 bytes, md5 `20e81c1053eed30b508919ab7af72a3c` |
| character check | `python3 comparison/tools/check_pdf_chars.py …` → `pages 311, failing 0 (outside 0, under-plate 0)` |
| Drive | `Design against the app.pdf` (`1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS`) replaced in place → **version 225**, md5 `20e81c1053eed30b508919ab7af72a3c`, 74,444,453 bytes |
| site tiles | 384 tiles for 96 ids (`l` 780×1690, `s` 400×866, both themes) + 384 lines rewritten in place in `site/pictures.sha256` (11,370 lines) |
| site patch | `comparison/side-by-side/font-recapture.patch` — 31,368,454 bytes, 385 file diffs, base site main `61b2aa5`, no PDF, no design tiles, no `data.json` |
| patch verified | `git apply --check --binary` clean in a fresh clone of `61b2aa5`; applied tree byte-identical to reference commit `78a087c` |

## Reproducing it

```bash
# doors (app on 3020, design on 3111, mock supabase on 54321)
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib BASE=http://127.0.0.1:3020/ \
  OUT=/tmp/ck/rc1 node comparison/tools/signup/batch-rows.mjs 5 6 7 … 56
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib BASE=http://127.0.0.1:3020/ \
  OUT=/tmp/ck/rc2 node comparison/tools/setup/batch-setup.mjs all
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib BASE=http://127.0.0.1:3020/ \
  MOCK=http://127.0.0.1:54321 OUT=/tmp/ck/rc3 node comparison/tools/feed/batch-feed.mjs all

# sheets: dry-run counts, then write, then prove the design panels never moved
python3 comparison/tools/signup/rebuild_sheets.py --base 8d6d7fb
python3 comparison/tools/signup/rebuild_sheets.py --base 8d6d7fb --write
python3 comparison/tools/signup/splice.py selftest 8d6d7fb

# book
python3 comparison/design-vs-app/build.py /tmp/ck/dv4.html
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib node /tmp/ck/mkpdf.mjs /tmp/ck/dv4.html /tmp/ck/dv4.pdf
python3 comparison/tools/check_pdf_chars.py /tmp/ck/dv4.pdf

# site
git clone https://github.com/nelsonmamudu/gsu-connect-side-by-side /tmp/sbs7
python3 comparison/tools/site/recut_tiles.py --plan /tmp/ck/gplan.json --site /tmp/sbs7 --base 8d6d7fb --write
```

---

## Addendum — pass 2, row 5 `auth-welcome` (Get started)

The book-wide pass re-shot row 5 with the pre-round-34 code, so the tallies above (408
captures, 102 sheets, 384 tiles, site `91f3de3`) describe that run. Pass 2 then reviewed that
one screen against the Book's frame and found a single visible defect: the app's subtitle inset
(`px-6`) wrapped the line at 375, where the Book keeps one line.

| item | value |
|---|---|
| app change | `src/components/launch/LaunchFlow.tsx` — subtitle inset `px-6` → `px-4` |
| captures replaced | 2 of 4 (`5-get-started-375.png`, `5-get-started-375-dark.png`); the 320 pair returned **byte-identical** |
| sheets rebuilt | 1 (`5-get-started-sheet.png`, design panels verified pixel-identical) |
| tiles re-cut | 4 (`auth-welcome` at `l`/`s`, light and dark) + 4 `pictures.sha256` lines |
| site base | `91f3de3` (confirmed by fresh clone; its tile tree and manifest equal the previous patch exactly) |
| site patch | `comparison/side-by-side/get-started-pass2.patch` — 219,733 bytes, 5 file diffs, no PDF, `git apply --check --binary` clean, applied tree byte-identical to reference commit `8f02b32` |
| measures that matched | mark tile 104 @ (143, 162.5), radius 28, design shadow string; title 34/700 −0.04em @ y 286.5 (205 px vs the Book's 206); wash within 2–3/255 in both themes; buttons 350×52 @ y 612.5 / 674.5 on `#00875A` and `rgba(120,120,128,.12)`; look-around @ y 736.5; legal @ y 773, 12/16.5, 37 px; copy word for word; all three doors land on the states the notes name |
| measured, not changed | the Book's global `letter-spacing: -0.012em`; the AA text roles `#5F6367` / `#007A51` / `#0B0F0D`; no fake status bar (the app reproduces the 54 px inset instead) — logged as deliberate differences 5 and 6 in `launch/README.md` |
