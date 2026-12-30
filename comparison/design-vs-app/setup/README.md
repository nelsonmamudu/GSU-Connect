# Chapter 03 · Fill my feed & permissions — the real build beside the design

Design screens 57–68. Twelve captures, all from the running app (`src/` at the
commit printed at the bottom of this file), not from a mock-up.

```
design/         the design's own screen, cropped to the phone (390 × 844)
app/            GSU Connect, captured at 375 and 320, light and dark
app/*-sheet.png design + the four captures in one strip (the image in the PDF row)
```

## What each screen is

| # | Screen | Built in | State today |
|---|--------|----------|-------------|
| 57 | Fill my feed 1 · Your courses | `src/components/setup/FillMyFeed.tsx` (step `courses`) | Built. Department and level are read-only from sign-up with **Wrong?** opening the real profile editor. Courses come from `src/lib/courseCatalogue.ts`, pre-ticked for the student's year; **Add a course code** takes anything the register does not hold. Hostel chips are optional. Continue → 58, Skip → Home. |
| 58 | Fill my feed 2 · Interests | same (step `interests`) | Built. Twelve interest bubbles in the design's order, three needed to continue, the count in the foot. |
| 59 | Fill my feed 3 · Connect with people | same (step `follow`) | Built. Suggestions come from the approved directory, the student's own department first; Connect toggles instantly and the foot counts to the badge. |
| 60 | Fill my feed 4 · Notifications | same (step `notifs`) | Built. Value first, three sample notifications, then **Turn on notifications**. |
| 61 | Feed ready | same (step `done`) | Built. Badge, and the real counts the flow collected (courses · interests · connections). |
| 62 | Permission · Notifications | same (step `perm-push`) | Built. The design's 288 px alert over the dimmed hero. **Allow** really asks: `pushEnable()` (service worker + FCM). A refusal lands on 67, never blocks. |
| 63 | Permission · Camera | same (step `perm-camera`) | Built. **Allow** calls `getUserMedia`; a refusal goes to 68. |
| 64 | Permission · Photos | same (step `perm-photos`) | Built. The web has no photo-library permission, so Allow goes straight on to the feed and the file picker asks for itself. |
| 65 | Permission · Location | same (step `perm-location`) | Built. **Allow While Using** calls `geolocation.getCurrentPosition` — the same read check-in uses. |
| 66 | Add to home screen | same (step `add-to-home`) | Built. The phone's own browser is pre-selected from the user agent; both guides are the real two-tap paths. Done and Don't show again both close it. |
| 67 | Notifications are off | same (step `push-off`) | Built as a screen: the gold banner, Open Settings (the real `nativeSettingsOpener`) and Maybe later, with the exact Settings path written out. **The design draws this as a small banner on Home** — that placement lands with the Home rebuild (69) in Chapter 04; until then it is a screen reached from the flow and from Settings. |
| 68 | Microphone, photos and location refused | same (step `denied`) | Built. Three cards, each saying what stops working, with Open Settings and the way to carry on without it. |

## Where it opens, and what it remembers

The flow is portalled over Home from `src/components/shell/PulseView.tsx`, after
the policy gate and before the first feed is read, so finishing it lands on a
warm feed. It asks **once per phone**: finishing or skipping writes
`gsu:feed-setup` in `localStorage` and the key is never asked for again.
`?setup=1` reopens the whole flow and `?setup=<step>` opens one screen — the
same doors Settings uses (Fill my feed, Add to home screen, Notifications are
off).

What it collects, in the order of trustworthiness:

| Item | Where it goes | Why |
|------|---------------|-----|
| Courses | `profiles.study_courses`, through `updateOwnStudyProfile` | The Study Library's own field. Uppercased, max 8 codes, 20 chars each — the service's existing rules, unchanged. |
| Connections | `gsu:feed-setup` → `connectedUids()` | **There is no follow graph in the schema.** Chapter 04's Connections tab filters the live feed by this local set; it never pretends a server query exists. |
| Interests | `gsu:feed-setup` | No column for them. |
| Hostel | `gsu:feed-setup` | No column for it. `study_courses` has a `__spot__:` slot for a study spot; a hostel is not a study spot, so it is not smuggled into it. |

## Deferred, said plainly

- **A follow graph.** Screen 59 connects people in this phone's memory only.
  Nothing is written to the database, so a connected student does not appear in
  the other person's followers, and the state does not survive a new phone.
  A `connections` table (two uids, a created_at, RLS that only lets either side
  read the row) is the work; it is not in this chapter.
- **The Home banner for 67.** Drawn as a screen here; the banner placement is
  Chapter 04's, because it lives on the Home screen that chapter rebuilds.
- **Photo-library permission (64).** The web has no such permission; the screen
  is honest about it and hides nothing.
- **Interests steering the feed.** Screen 58 saves the interests; nothing reads
  them yet. Ranking For You by them is a separate change and is not claimed.
- **The hostel powering Clash and Trending** (design note on 57). Saved, not yet
  consumed.

## Deviations from the drawing

- Interest bubbles are line icons in a 22 px tile, not emoji: the design system
  bans interface emoji (`npm run check:emoji`). Same grid, same order, same
  words.
- The chips row on 57 sits **above** Continue instead of under it, which is
  where the design's own footer ends up overlapping them.
- At 320 the course list scrolls under the pinned Continue; the row itself is
  unchanged.
- The badge on 61 reads "Connected with 3 of 5" — the flow's real count — not
  the design's sample "240 posts, 18 moments and 3 notices", which cannot be
  true on day one for a new account.

## Checks

`npm run lint`, `tsc --noEmit`, `npm run build` and `npm run check:budget` are
green at the commit below (JS 200.0/200.0 KB, CSS 42.0/42.0 KB, first load
unchanged — the flow is a lazy chunk). `npm run test:fill-my-feed` covers the
register, the cleaning rules, the once-only store and the `?setup=` doors.

## Noto Emoji (added after Chapter 03's first pass)

The interest bubbles on design 58 were line icons. That deviation is gone: every
emoji in the app — the twelve interest bubbles, the six quick reactions, the
anonymous card's chips, chat reaction rows and the emoji picker — is drawn by
`components/ui/NotoEmoji` from the Noto pack in `public/noto-emoji/`
(3,750 SVGs, 41.7 MB, pinned at `3f09871`, SIL OFL 1.1). The Microsoft Fluent
assets and their eager `import.meta.glob` were deleted with the old manifest.

The picker lists the 3,722 keys the pack can actually draw. Flag glyphs (the 26
regional indicators and the two tag sequences) are left out of the manifest:
`2D/svg` ships no flag art, so a flag tile would have been an empty square. A
flag already stored on a reaction or a message is untouched and renders as its
Unicode glyph through `NotoEmoji`'s text fallback, which also covers an SVG that
fails to load. `notoFile()` zero-pads each codepoint to four hex digits, which is
how `#`, the keycaps and `©`/`®` resolve to the pack's own filenames.

## Round 33 — re-shot from the fixed font stack (rows 57–68)

`node comparison/tools/setup/batch-setup.mjs all` re-shot this chapter's twelve rows at both
widths and both themes: 48 capture files replaced, 12 sheets rebuilt, design panels untouched.
`68-refused-location` and `68-refused-photos` are working copies from an earlier pass that no
door writes and no book row renders, so they still carry the pre-fix face and are deliberately
left alone rather than approximated. See `comparison/design-vs-app/recapture-2026-12-28.md`.

## Round 42 — chapter 03's motion pack wired, and this chapter's residuals measured (rows 57–68)

**What was wired.** A new module, `src/lib/feedMotion.ts` (262 lines), carries this chapter's pack:
`FF_ROUTES` (one recipe per row, taken from `docs/motion/04-screen-motion/03-fill-my-feed-and-permissions.md`),
`ffRoute` (the leaving-screen runner, with row 63's own 260 ms `sheet-dismiss` override),
`ffClose` (the two exits the rows name: `fade-through` 200 ms, `fade-out` 180 ms) and
`FF_MOTION_CSS`. Its tokens and its route runner are imported from `src/lib/signupMotion.ts`, not
re-declared — one motion system serves both chapters. `FillMyFeed.tsx` moved its twelve screens
into `tree(target)` so a transition can render a copy of the step that is going; at rest
(`leave === null`) the flow returns exactly the tree it returned before, which is why the plates
survive. The old hand-tuned rules went as the pack arrived: `Btn`'s `transition active:scale-[0.99]`
→ `.ff-m-press`, the hostel `Chip`'s `transition` → `.ff-m-chip`, the interest tile's `transition` →
`.ff-m-tile`, and `.ff-m-row` / `.ff-m-back` / `.ff-m-link` / `.ff-m-seg` / `.ff-m-stamp` /
`.ff-m-shake` / `.ff-m-toast` added. `grep -n "transition \|active:scale\|animate-" src/components/setup/FillMyFeed.tsx`
now matches one line only, and it is a sentence of prose (line 342, "A transition needs the screen that
is leaving…") — no Tailwind motion utility is left in the file: one motion system per screen, no residue
of the old one.

**Proof that it runs, and proof that nothing blinks.** `/tmp/ck/p9/motion.mjs` drives the same
session as `batch-setup.mjs` at 375 × 844 but with `reducedMotion: 'no-preference'`, and asks the
browser what it is doing (frames in `/tmp/ck/p9/mv/`):

| check | measured in the app | the row asked for |
| --- | --- | --- |
| 57 → 58, 90 ms after Continue | two layers, leaving `translateX(-89.6px)`, entering `translateX(0.4px)`, both 280 ms | `flow-step` x ±24 %, 280 ms |
| resting tree after it | `document.getAnimations()` → `[]` | nothing loops |
| `Btn` held down | `matrix(0.9716…)` = scale 0.97, `0.371s, 0.14s, 0.08s` | press 0.97 on SP.tap |
| interest tile held | 0.9767, `0.371s` + three `0.14s` | press + 140 ms accent cross-fade |
| hostel chip held | 0.9518 mid-spring, `0.421s, 0.14s ×3` | chip 0.94 → 1 Snappy |
| step bar segment | `transition-duration: 0.32s` | progress tweens 320 ms |
| 60 → 62, 120 ms after Allow | three animations at 340 ms (in, out, the 0.12 dim) | `push` 340 ms |
| 66 "Done" | `.ff-root` opacity 0.147 at 90 ms | `fade-out` 180 ms |
| 63 → 68 denial | `ff-shake` 320 ms running, `[]` 900 ms later | shake once, not a loop |
| 67 "Maybe later" | `ff-toast-out` 180 ms, then the screen fade | toast / banner |
| 61 mount | `ff-stamp` 280 ms, settled to the resting style | Success → Stamp |
| infinite animations, any row | `0` | chapter rule |

**The plates did not move.** `BASE=http://127.0.0.1:3020/ node comparison/tools/setup/batch-setup.mjs 57 … 68`
re-shot all 48 capture files and the 12 sheets were rebuilt with `comparison/tools/signup/sheet.py`:
`git status --short comparison/` returned **0 changed files** — 48 plates byte-identical, 12 sheets
byte-identical. Sheets rebuilt: 12; sheets that changed: 0. The chapter-02 gate
(`bash /tmp/ck/p8/gate2.sh`) still prints `GATE: 32 byte-identical to the Book, 0 moved`.
The same run also re-shot this driver's Home rows 69–73, which the driver owns but this chapter
does not: 16 of them differ from the committed plates because the feed's relative dates have moved
on. Re-capturing row 69 from `HEAD`'s own sources (my two files removed) reproduced the same
≈430 000-pixel difference, so the drift is the fixture's, not the motion pack's — those 16 files
were reverted with `git checkout --` and left for the Home chapter's own pass.

**Budget.** `npm run check:budget`: first-load JavaScript **163.4 KB** against the 192 KB alarm,
stylesheet **41.8 KB** of the 42.0 KB ceiling — unchanged from before the pack existed, because
`FF_MOTION_CSS` is a JS string injected by the flow and rides in the lazy chunk. No ceiling was
raised and no shared rule was deleted to make room.

**Not wired, because the app has no element to run them on** (recorded, not invented):
row 59's `progress-ring` — 59's reward line is text ("x of 5 · Social Butterfly badge"), not a ring;
row 63's `shutter` — the web flow calls `getUserMedia` and stops the track, there is no viewfinder to
snap; rows 61–65's `push-back` edge swipe — the 24 px finger-driven gesture has no browser event to
bind, so the back chevron runs the mirrored push; row 64's `sheet` — that is the gallery picker under
the alert, which is not built.

**Residuals, measured rather than eyeballed** (design frame cropped at `(20, 20, 800, 1708)`,
780 × 1688 device px = 390 CSS px wide, against 390-class plates; scripts in `/tmp/ck/p9/`,
`geom.txt` and `band.py` output):

- The brand foot band is **geometrically identical** in both: `h 52.0`, `x 20.0…369.5 w 349.5`. The
  app's sits a uniform **14 px lower** on every row measured (57/58/59/61 design `y 758.0…809.5` vs
  app `y 772.0…823.5`; 60/66 design `y 696.0…747.5` vs app `y 710.0…761.5`).
- The design frames paint the phone chrome the app does not: an ink band at `y 0.0…44.5` (9:41,
  signal, battery) and a home indicator. That is the whole of the step-bar offset — design `y 106.0…109.5`
  vs app `y 58.0…61.5`, 48 px, both `h 4.0`, both `x 20.0…102.5`. Raw-y comparison is meaningless
  here; every number below is taken after aligning on a landmark band.
- 57 — check discs `h 22.0 × w 23.5` in the design vs `h 17.0 × w 19.5` ink in the app (the box is
  `h-5 w-5` = 20 px, the frame's is 22); the frame fits **six** course rows (`y 392…671`, 65 px pitch)
  where the register gives us **five**; title ink `h 30.5` vs `h 32.5` — the app's 34 px `.t-title`
  face sits 2 px taller, the known chapter-01 residual.
- 58 — same 3-column grid, same order, same selected state (soft green + 2 px ring), same copy
  ("What are you into?" / "Pick at least 3. You can change this anytime."). The tiles themselves
  differ: the frame draws them **100 px tall with a 20 px radius** (bands `y 213…312.5`, `321…420.5`,
  `429…528.5`), the app draws `h-20` = **80 px** with `rounded-2xl` = 16 px (bands `y 158…241.5`,
  `248…331.5`; the extra 4 px measured is the 2 px selection ring). Twelve interests in both, four
  rows in both.
- 59 — the frame's rows are `h 48…52.5` from `y 229`; ours are `h 40.0` from `y 207` (`py-[9px]`
  around a 40 px avatar): six rows each, 8 px shorter per row. The frame's avatars are the four-segment
  ring, ours are photos with the ring treatment wherever a profile has one (the standing rule).
- 60 — the hero block matches 1:1 (`h 116.5`, `x 143…246`); only the 14 px foot offset separates them.
- 61 — hero `h 116.5` vs `h 112.0` (4 px on a 104 px tile, the shadow band), two text bands and the
  badge band `h 56` match shape for shape at −76 / −74 px.
- 62–65 — the alert is **290 × 203.5** in the frame and **288 × 199.5** in the app (`w-[288px]`), and
  the dimmed backdrop is the *same colour* in both, `rgb(153, 153, 153)` sampled at eight points on
  every row. Row 62 lands within 2 px of the frame (`y 320.0…523.5` vs `y 322.0…521.5`); rows 63–65
  sit 9 px lower because their body copy wraps one line differently.
- 66 and 68 match on copy, card geometry and foot labels — the frame's "Done" / "Don't show again"
  and the three refused cards with the same three bodies are what the app renders.

**Two claims of mine corrected.** (1) Row 62's app plate is not a white screen: the dimmed
system-alert backdrop is present and identical in colour to the frame — my earlier read of the
composite was wrong. (2) The dark plates are dark: `57-setup-courses-375-dark.png` measures mean
21.1 with 2.1 % near-white against the frame's 33.6 / 2.6 %, so the flow really does render in dark.

**Two frames read side by side, not from memory** (`/tmp/ck/p9/cmp/foot-57.png`, `rows-57.png`,
`duo-58.png` — light and dark of the same row, four panels deep):

- Row 57's **light** frame draws the course list as hairline rows and its **dark** frame wraps each row in
  its own rounded card. The app draws hairlines in both themes, so the dark pair differ in structure while
  the light pair agree; the sheet's `design dark` panel is where that shows. The Continue band was sampled in both
  themes and matches to the byte: `rgb(0, 135, 90)` = `#00875A` in light and `rgb(43, 214, 140)` = `#2BD68C`
  in dark, in the frame and in the app alike.
- Row 58's tiles: the frame's selected tile keeps its **label colour** (ink in light, white in dark) and marks
  the state with the fill plus the 2 px ring; ours recolours the label to `--brand-ink`. Same emoji, same
  order, same ring, one colour decision apart.
