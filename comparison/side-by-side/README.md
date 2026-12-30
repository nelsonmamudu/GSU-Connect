# Side-by-side site: the outline rebuild

The site is `nelsonmamudu/gsu-connect-side-by-side` (public, static, no build step):
<https://gsu-connect-side-by-side.vercel.app>.

**Pushing to that repo from this sandbox is refused.** Reading it works; every write returns
403 - `remote: Permission to nelsonmamudu/gsu-connect-side-by-side.git denied to nelsonmamudu` -
for `main`, for a new branch, for `gh`, and still on the third attempt on 28 December 2026. So
the work is carried here as patches instead.

**The outline rebuild landed.** `main` is now `ca542d2 Outline rebuild: 25 groups, 198 flows and
667 Door Book screens`, with `8090cb9 Add Vercel build script to publish the static site folder`
on top of it. `outline-rebuild.patch` (45,640,467 bytes, 907 paths) stays here as the provenance
record of what was handed over — **do not apply it to today's `main`**, it will conflict with the
commit that already landed. The live artefact is the small one below.

## Apply it — the launch tiles (book round 32)

`launch-round32.patch`, 1,668,177 bytes, 17 paths: the four chapter-01 GSU tiles at their four
sizes (16 WebP) plus the matching lines of `site/pictures.sha256`. Cut against `8090cb9` and
verified with `git apply --check --binary` in a fresh clone.

```
git clone https://github.com/nelsonmamudu/gsu-connect-side-by-side.git
cd gsu-connect-side-by-side            # main at 8090cb9, the commit the patch was cut against
git apply --binary /path/to/launch-round32.patch
git add -A
git commit -m "Launch tiles re-shot (book round 32): the app draws its own Instrument Sans"
git push origin HEAD:refs/heads/freebuff/launch-round32
```

Then open the PR into `main`, and replace `site/pdf/Design against the app.pdf` by hand with
`comparison/design-vs-app/design-vs-app.pdf` from this repo (311 pages, 74,733,893 bytes,
md5 `32825e1a7efdb45a79a5976309efb106`, 28 December 2026). Drive holds the same bytes: file
`1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS`, version 224, md5 verified against the local file. The PDF is
not in the patch because it is 75 MB; `data.json` states its page count in the drawer note, so the
two should move together.

The branch this pass was made on is `freebuff/launch-round32`, commit `fe2ef5c`, parent `8090cb9`.
No PR exists: the push that would have created it was refused.

## How a tile is rebuilt

So the next pass does not have to re-derive it — the recipe reproduces the committed bytes exactly:

- Light capture → `site/i/l/g/<id>.webp` at 780 × 1690 and `site/i/s/g/<id>.webp` at 400 × 866.
- Dark capture → the same two sizes under `site/i/d/l/g/` and `site/i/d/s/g/` (`i/d/` is the dark
  theme, not the detail view; `i/s/` is the small light one).
- Source: `comparison/design-vs-app/<chapter>/app/<n>-<label>-375{,-dark}.png`, through LANCZOS,
  saved `WEBP quality=82, method=6`.
- `site/pictures.sha256` is one line per file under `site/i` (11,370), keyed and ordered as the
  repo's own build step writes it — rewrite only the lines whose bytes changed.

## What the patch does

1. **New outline, from the mapping.** `docs/flows/outline.b64.part0*` gunzips to the master flow
   list of the six apps (24 groups, 774 entries) and the Door Book mapping (25 groups, 198 flows,
   667 screens). `data.json` now holds exactly that: chapters are the mapping's groups, topics its
   flows in mapping order, and each step is one Door Book screen in the atlas page order, so all
   667 appear once. The old shape (15 chapters, 291 steps) is kept in `docs/flows/data-before.json`
   because that is where the six apps' screens, flow names and GSU tags come from. A screen that
   fits no flow would land in a final group called "Screens with no flow"; nothing needs it today,
   and the script asserts on it either way.
2. **Captures re-sourced from the PDF, not from file order.** Every GSU Connect tile is now the
   app screen that the same row of the 2026-12-28 PDF shows - 214 paired rows, plus the p.626 deal
   page that was captured as the second plate of the p.89 row. 208 of the 214 that existed before
   sat on the wrong id: a reaction picker stood under `su-level-list`, "Delete message?" under
   `su-code-wrong`, and the "You're in, Ibrahim." badge under `home-sponsored` (that badge is the
   p.51 `su-approved` capture, which is where it now sits). Of the 212 files that were there, 5 sat on the
   id of the screen they show and 207 did not; 26 of them were literal copies of another capture.
   The column now holds 215 screens: 95 ids kept, 120 gained a capture, and 117 lost one because
   their PDF row pairs no app screen. `docs/flows/paired-sources.json` names the GSU-Connect file
   behind every capture and says whether the row was checked by eye (116) or matched by app screen
   name (99).
3. **Kept.** The 8 columns (`W T H I X F` + GSU Connect + The Door Book design), all 4,035 six-app
   screens (4,029 from the zips plus the 6 Instagram walkthrough frames), `theme8` dark switch,
   `apps7` column toggles, `width7` size, both PDF links, the image path rules under
   `site/i/[d/]{l,s}/<app>/`, and `pictures.sha256` regenerated with the repo's own command
   (11,370 lines, covering every file under `site/i`).

## What was checked

`docs/flows/build-outline.py` prints its placement audit and refuses to write when a step shows an
id with no image or no reference group. It was run twice: in the working branch and again in a
fresh clone with the patch applied, where `site/data.json` came out byte for byte the same, and the
manifest command reproduced `site/pictures.sha256` exactly.

Chromium (Playwright, the same launcher as the app's QA harness) then drove the applied clone at
1440x900 and 390x844 in light and dark, and all four combinations:

- the structure read back out of the page's own `data.json`: 25 groups, 198 flows, 778 steps,
  667 design ids, 4,035 app ids, 215 GSU ids, 101 with a dark capture, 215 names, 8 columns, 2 PDFs;
- all 25 group hashes navigate through the site's own router and render at least one step;
- each spot-check screen (`splash`, `auth-welcome`, `applock-locked`, `signin`, `delete-account`,
  `human-check`, `faceid`, `applock-offer`, `post-cards`, `deal-detail`, `reactions-all`) shows a
  GSU tile in the same step as its own design tile, and the bytes the browser fetched match the
  SHA-256 of the capture built for that screen - in dark they match the dark capture, and the src
  moves to `i/d/`;
- tapping one opens the full-size viewer with the same bytes at the big size;
- zero console errors and zero failed image requests in every run.

One name to know about: `del-account` is not a Door Book screen. The atlas calls it
`delete-account` (p.539), so that is the id the site uses.

## Apply it — chapter 03's status line (pass 8, 29 December 2026)

`feed-chapter03-pass8.patch`, **467,247 bytes, 1 path** (`site/data.json`). Cut against
`89ad2bf Publish Design against the app PDF v231 (313 pages)` and verified twice in a fresh clone of
that commit: `git apply --check` passes, and after applying, a walk of `chapters[].topics[].r` finds
**0** rows among the twelve chapter-03 ids still carrying the words "not in GSU Connect".

What it changes: seven design-column rows — `setup-courses`, `setup-interests` + `setup-follow`,
`setup-notifs`, `setup-done`, `perm-push` + `perm-camera` + `perm-photos` + `perm-location`,
`perm-denied-set`, `add-to-home` — had `· not in GSU Connect` in their title, twice on three of them.
All twelve ids are listed in that same file's `G` array, and all twelve have GSU tiles at every size
under `site/i/*/g/`, so the annotation was stale. The patch removes the suffix and nothing else: no id
moves, no group changes, `perm-push-off`'s `· partly` stays because row 67 is still a screen of its own
rather than Home's banner.

```
git clone https://github.com/nelsonmamudu/gsu-connect-side-by-side.git
cd gsu-connect-side-by-side            # main at 89ad2bf, the commit the patch was cut against
git apply /path/to/feed-chapter03-pass8.patch
git add site/data.json
git commit -m "Chapter 03 rows: the flow is in GSU Connect (data.json status line, pass 8)"
git push origin HEAD:refs/heads/freebuff/feed-chapter03-pass8
```

**No tile bytes move in this pass, so `site/pictures.sha256` is untouched.** Pass 8 wired chapter 03's
motion pack (`src/lib/feedMotion.ts`) and then re-shot all 48 plates and rebuilt all 12 sheets:
`git status --short comparison/` came back with **0 changed files**, so the images already on `main`
are the current build. The Home rows the same driver owns (69–73) drifted on their relative dates and
were reverted, not published — they belong to their own pass.

**The PDF still moves by hand.** Replace `site/pdf/Design against the app.pdf` with this repo's
`Design against the app.pdf` at the working-tree root — git-ignored, so it is not in the clone, and it
is the file Drive also holds: **313 pages, 75,363,812 bytes, md5 `fad7071984d4ccd374975b5e2f0fe041`**,
printed 29 December 2026 from `comparison/design-vs-app/build.py` → `build.mjs`. Drive holds the same bytes under the same file id
(`1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS`) at **version 232** — the content was replaced in place, no second
document was created. `site/data.json` needs no page-count edit for it: `pdfs[0].n` already reads
"313 pages · GSU Connect design against the app (29 December 2026)" and the deck is still 313 pages.
