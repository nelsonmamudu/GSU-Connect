# Chapter 07 — the camera, the edit studio and the post details (153–185)

Captured from the running app against the local Supabase double
(`comparison/tools/create/batch-create.mjs`), mirroring the feed batch driver.

**Pass 1 (rows 153–169)** is the camera and the edit studio: all fifteen
screens are **Always-dark** in the design, so each row paints the same dark
surface in both themes. **Pass 2 (rows 170–185)** is the post details, the
audience and the fun tools: these rows are **theme-aware** (light + dark)
except the always-dark `voice-review`, `details-anon-on` and `meme-edit` rows.

Each row is one six-panel sheet: the design in light and dark, then the real
build at 375 and 320, light and dark.

## Layout

| dir | contents |
|-----|----------|
| `design/` | the design plates, `<id>.png` (light) and `<id>-dark.png` (dark), 780×1688 |
| `app/` | the app captures at 375 and 320, light and dark (`<row>-<id>-<width>[-dark].png`), plus `<row>-<id>.png` (the 375 light capture used as the row's middle cell) |
| `sheet/` | the six-panel sheets, `<row>-<id>-sheet.png` (2076×754) |

## The rows

### Pass 1 · the camera and the edit studio (153–169)

| # | design id | row | what it is |
|---|-----------|-----|------------|
| 153 | `create-camera` | 153-create-camera | the camera door — full-bleed viewfinder, recording timer, mode chips, capture control |
| 154 | `cam-tools` | 154-cam-tools | the camera's tool row — flip, flash, timer, grid, aspect, settings |
| 155 | `edit-text` | 155-edit-text | overlay text on the frame — fonts, colour, size, alignment |
| 156 | `edit-stickers` | 156-edit-stickers | sticker presets as a bottom sheet over the frame |
| 157 | `edit-draw` | 157-edit-draw | freehand draw — brush, eraser, highlighter, undo, redo |
| 160 | `edit-music` | 160-edit-music | song picker as a bottom sheet, picked-track strip |
| 161 | `edit-crop` | 161-edit-crop | crop overlay — aspect ratios, rotate |
| 162 | `create-multi` | 162-create-multi | multi-capture — strip above the shutter, thumbnail row |
| 163 | `gallery-albums` | 163-gallery-albums | the frame's source picker — album list with counts |
| 164 | `video-trim` | 164-video-trim | trim view — scrubber, handles, range readout |
| 165 | `clip-tools` | 165-clip-tools | the clip's action row — mute, speed, loop, draw-on, delete |
| 166 | `clip-recording` | 166-clip-recording | the live recording surface — indicator, timer, pause, stop |
| 167 | `clip-review` | 167-clip-review | the review surface — play/retake, trim entry, post/discard |
| 168 | `create-video` | 168-create-video | the video capture door — record button, timer, mode chips |
| 169 | `create-captured` | 169-create-captured | the edit hub — captured frame with the edit rail above it |

### Pass 2 · the post details, audience and fun tools (170–185)

| # | design id | row | what it is |
|---|-----------|-----|------------|
| 170 | `create-share` | 170-create-share | Post details — caption, audience, anonymous toggle, location, tags, topic |
| 171 | `place-search` | 171-place-search | place search (sheet) — campus places first, then the wider area |
| 172 | `tag-people` | 172-tag-people | tag people — photo with a tag chip, search, connection rows |
| 173 | `close-friends` | 173-close-friends | the close-friends list — private, instant add/remove |
| 174 | `class-group-pick` | 174-class-group-pick | choose a class group (sheet) — tick the groups you're in |
| 175 | `moment-audience` | 175-moment-audience | Moment audience (sheet) — connections, close friends, choose people |
| 176 | `voice-review` | 176-voice-review | voice post after recording — waveform, mask, post (always dark) |
| 177 | `drafts` | 177-drafts | the drafts list — photo, text and voice drafts |
| 178 | `upload-failed` | 178-upload-failed | the three failure notes — failed, too long, too big (Error) |
| 179 | `details-anon-on` | 179-details-anon-on | Post details with anonymous on — locked rows, mask banner (always dark) |
| 180 | `event-create-2` | 180-event-create-2 | event form step 2 — cover, date, place, who can see, published |
| 181 | `topic-pick` | 181-topic-pick | topic picker (sheet) — the fifteen campus chips |
| 182 | `quick-poll` | 182-quick-poll | This or That quick poll — two image cards, swap, keyboard |
| 183 | `meme-templates` | 183-meme-templates | meme template grid — search, chips, six templates |
| 184 | `meme-edit` | 184-meme-edit | meme editor — two text boxes, tool row (always dark, Keyboard) |
| 185 | `create-audience` | 185-create-audience | audience sheet — everyone, connections, department, close friends, class group |

## The viewfinder

No capture in this chapter depends on `getUserMedia`. The viewfinder and clip
surfaces are drawn with the design's own photo asset (`public/photos/p1..p12.jpg`)
as a background-cover div, mirroring the renderer's `Photo` primitive. This is a
stated departure: the chapter is the door and the edit studio, not the camera
driver, so the frame is the design's plate as a cover rather than a live feed.

## Departures (Pass 1 review)

**Icon glyphs drawn inline.** The app aliases `lucide-react` to
`src/components/system/icons/final.tsx`, whose glyph map carries the wrong shape
for several icons the design uses: `Zap` is a sparkle (the design's is a lightning
bolt), `SwitchCamera` and `RotateCcw`/`RefreshCw` are swap arrows (the design's are
a camera-with-rotate-arrows and a single rotate arrow), and `Settings` is a gear
(the design's `Settings2` is sliders). Rather than touch the shared icon set, the
chapter draws the design's own lucide paths inline in `Create07Base.tsx`
(`BoltGlyph`, `SlidersGlyph`, `FlipCameraGlyph`, `RotateArrowGlyph`,
`CameraXGlyph`, `ListCheckGlyph`). They are markup, not CSS, so the stylesheet
budget does not move.

**Stickers and the text cursor drawn as markup.** The design plates themselves
draw the sticker glyphs as missing-font boxes, and the capture environment has no
emoji font either, so the design's emoji sticker glyphs (and the 🔥 in the text
overlays) render as tofu. The drawn SVG stickers are the right call: the eight
sticker tiles are drawn as their own SVG (`StickerFire` … `StickerSparkle`), and
the text cursor the design draws as a narrow vertical dark strip with the letters
stacked top to bottom is drawn as a `NOTES` tag (`NotesTag`, vertical `NOTES` on a
dark strip, tilted `-3deg`) — in `edit-text` after "Day 1" and in
`create-captured` after "Faculty Week". The 🔥 glyph itself is dropped from those
two overlays; the tag is the design's cursor.

**Mint-green action buttons.** The design's `Btn` default variant is the accent
(mint green, `#2bd68c`, black label). The `Next` pills on `create-multi` and
`clip-review` use a new `green` variant of the chapter's `Btn` rather than the
white variant.

**"2 of 3" spacing.** The multi-photo count reads `2 of 3` with a small
letter-spacing so the spaces stay visible at 320.

## Departures (Pass 2 review, rows 170–185)

**Theme-aware surfaces (the main Pass 2 departure).** Pass 1's root and every
rule read the app's dark tokens directly because all fifteen rows are Always-dark.
Pass 2's rows 170–175, 177–183 and 185 are theme-aware in the design, so they
paint through the app's own tokens (`--bg`, `--card`, `--ink`, `--ink-2`,
`--fill`, `--line`, `--brand-fill`, `--sky`, `--indigo`, `--gold`, `--red`) and
follow the global light/dark theme. The three rows the design marks Always-dark
(176 `voice-review`, 179 `details-anon-on`, 184 `meme-edit`) keep Pass 1's
hard-coded dark surface in both themes, exactly as the design draws them. The
root `.c07-root` keeps its `#000` base; the theme-aware screens paint a full
`.c07-page` over it.

**More inline glyphs (the icon set still does not carry them).** Pass 2's design
uses lucide icons the app's `final.tsx` alias does not export at all: `MessageCircleOff`,
`Palette`, `AArrowUp`, `CloudOff`, `FileWarning`, `UserRoundCheck`, `VenetianMask`,
`AudioLines` and `ArrowLeftRight`. Rather than touch the shared icon set, these are
drawn inline in `Create07Base.tsx` from the design's own lucide-react paths
(`MessageCircleOffGlyph`, `PaletteGlyph`, `AArrowUpGlyph`, `CloudOffGlyph`,
`FileWarningGlyph`, `UserRoundCheckGlyph`, `VenetianMaskGlyph`, `AudioLinesGlyph`,
`ArrowLeftRightGlyph`). Markup, not CSS — the stylesheet budget does not move.

**Light sheets.** Pass 1's `Sheet` primitive paints a dark card because it rises
over the dark camera. Pass 2's sheets (`place-search`, `class-group-pick`,
`moment-audience`, `topic-pick`, `create-audience`) rise over a theme-aware page,
so the `Sheet` gains a `tone="light"` variant that reads the app's `--card` /
`--ink` tokens. The dark `edit-stickers` and `edit-music` sheets keep the default.

**The toggle hit area.** The design's toggle is a 31×51 pt control; the app's
44 pt touch-target guardrail requires 44 pt. The toggle button carries a 44 pt
hit area (`.hit-44`) while the track and knob are drawn as pseudo-elements at the
design's 31×27 pt, so the visual is the design's and the tap target is compliant.

**The `Btn` gains `gray` and `plain` variants.** Pass 2's sheets and the
upload-failed cards use secondary (`gray`, `var(--fill)`) and text-only (`plain`,
transparent) buttons the design's `Btn` does not have; these are added to the
chapter's `Btn` only.

**Quick-poll keyboard.** The design's `quick-poll` is a Keyboard state with a
suggestion row. The capture has no keyboard asset, so the keyboard area is drawn
as a `.c07-kb` block (a fill surface with a suggestion row and a send control)
rather than a real keyboard — the same approach Pass 1's design-only controls
take. The Swap button swaps the two sides in place (no push), as the design's
DOOR note specifies.

**Event-create-2 STATE-MATRIX.** The design's row 180 spec is a STATE-MATRIX
(cover · date · place · who can see · published). This row builds the one route
the matrix names: the cover, the date strip, the place row (opens `place-search`),
the who-can-see row (opens `moment-audience`) and the Publish control. The
"Event published" result is reached through the app's own `event-detail` door
via `api.external`, not drawn as a second screen in this row.

**REQUIRED-not-drawn controls wired.** Four controls the design's drawing shows
without a tap are wired to their doors: the Topic row on `create-share` opens
`topic-pick`; Save as draft on `upload-failed` opens `drafts`; Close friends on
`create-audience` opens `close-friends`; the class-group row on `create-audience`
opens `class-group-pick`. The toggles (Post anonymously, Turn off comments, Mask
my voice) are state-change-only controls and toast or navigate as the spec names.

**Cross-chapter destinations via `api.external`.** Rows whose way-out lands on a
screen outside Chapter 07 (Share → uploading, Post → posted, Try again → voice,
Trim video → video-trim, Choose another → gallery, Publish → event-detail,
Post → gist-sent, Share Moment → posted, Post → home-poll, Upload your own →
gallery) call `api.external(id, title)` — the same pattern Pass 1 uses — rather
than building those screens inside this chapter.

## Departures (Pass 2 fix turn, rows 170–185)

**Upload-failed card bars (fix I).** The fault brief described cards 2 and 3 of
row 178 `upload-failed` as carrying a "blue line". Pixel sampling of the design
plate showed the bars in cards 2 and 3 are **empty grey tracks** (no fill) in
both themes — card 1 alone carries the red 64% fill. The app matches the design
render: card 1 is a red-filled bar at 64%, cards 2 and 3 are empty grey tracks.
The `.c07-uf-bar-fill.blue` rule that a literal reading of the fault would have
drawn was created and then removed, so the rendered plates match the design.
This is the one deliberate deviation from the fault brief's wording; everything
else in the fix turn is implemented as written.

## Departures (Pass 2 fix turn 2, rows 170–185)

**Drawn keyboard on meme-edit (row 184).** The design's `meme-edit` is a
Keyboard state (`Page keyboard overlay={<Keyboard />}`) — a keyboard rises over
the meme photo. The app has no keyboard asset, so the area under the font pill
is drawn as a `.c07-kb` block (a compose row with an "Add text…" field and a
send control, plus three rows of letter keys) on the always-dark surface, the
same approach the `quick-poll` row (182) takes. This is a drawn keyboard
departure, not a real keyboard — the keys are static markup.

**Drafts rows restored to cards (row 177).** The previous fix turn read row 177
`drafts` as flat hairline rows (fault H). That was a misread: the design draws
cards in both themes (`rounded-[20px] bg-card p-3 mx-4 mb-2.5`). The flat
hairline rows were replaced with the design's rounded card rows
(`border-radius:20px`, `var(--card)` background, `1px` `var(--line)` ring,
`12px` padding, `0 16px 10px` margins) in light and dark.

## Pass 3 · Composers, posting lifecycle and the create menu (rows 186–194)

**Nine new screens.** `create-text` (186), `create-poll` (187), `create-voice`
(188), `create-gallery` (189), `create-uploading` (190), `create-posted` (191),
`create-discard` (192), `content-types` (193) and `create-menu` (194) — all
implemented in `Create07Screens.tsx`, wired through `Create07Door.ts` and
`Create07ChapterView.tsx`, with full `.c07-*` CSS in `create07Motion.ts`.

**Gallery grid overflow (row 189).** The 3-column photo grid overflowed the
right padding by ~4.5 CSS px at 320 px — the flexbox `min-width:auto` bug on
grid items. Fixed with `min-width:0;overflow:hidden` on `.c07-gal-grid-3` and
`.c07-gal-cell-3`, and by removing the grid's horizontal padding to match the
design (full-width, zero side padding).

**Rings container overflow (rows 190/191).** The six story-ring avatars
overflowed into the right padding area. The rings container gained
`min-width:0;width:100%;max-width:100%;box-sizing:border-box` and each ring
item gained `overflow:hidden`. The ring avatar `<span>` gained `display:block`
so its `width`/`height` and `background-image` render correctly. The
overflowing ring content is clipped at the container boundary, matching the
design's `overflow-hidden` behaviour.

**CreateMenu type safety.** Replaced the `api.go(to as never)` cast with a clean
`CREATE_MENU_GO: Partial<Record<string, Create07ScreenId>>` map. Camera / Text /
Poll / Voice / Meme route to chapter screen ids via `api.go(dest)`; Clip and
Anonymous route via `api.external(to ?? 'pulse-compose', t)`. No type casts
remain.

**CreateMenu destinations.** `CREATE_MENU_GO` map routes Camera/Text/Poll/Voice/Meme
to chapter ids via `api.go(dest)`; Clip→`clips-create`, Anonymous→`pulse-compose`
via `api.external`. No type casts remain.

## Departures (Pass 3 fix turn, rows 186–194)

**Voice background gradient (row 188).** The `.c07-vc-bg` gradient
(`linear-gradient(to-b,#152538,#132745)`) was initially hidden behind the page
by `z-index:-1`. The gradient is now at `z-index:0` with the voice content
(`timer`, `wave`, `mask`, `cancel`) raised to `z-index:2` so the design's dark
blue gradient renders above the page base.

**Custom full-width bottom sheets (rows 193, 194).** The design's
`content-types` and `create-menu` sheets are full-bleed bottom sheets flush to
the screen edges (rounded top corners only, no grabber, no inset margins). The
shared `Sheet` primitive has inset margins and a grabber, so these two screens
use custom sheet containers (`.c07-ct-sheet`, `.c07-cm-sheet`) that stretch
full-width with `border-radius:28px 28px 0 0` and no side padding. The
`create-menu` sheet adds a centred "Create" title with a close X top-right.

**190 uploading card layout.** The design's "Posting…" card is a light-grey
rounded card with a square photo on the left and the bold "Posting…" text with
a green progress bar on the right — no avatar/name/dept header. The card is
rebuilt as `.c07-up-card-190` with a 72px square photo, bold text, and the
progress bar inline.

**191 posted toast position and card.** The success toast is a black pill at
the very top of the screen (not below the header). The post card's photo is
full-bleed (no border radius), the meta reads "Computer Science · 200L · now",
and the avatar ring is light-grey (not green). `#FacultyWeek` is plain text
(no brand-colored span).

**Discard action sheet (row 192).** The sheet sits over a dimmed "New post"
backdrop (grey `rgba(153,153,153,.5)`). The two action rows are joined cards:
"Discard post" in a red tint, "Save as draft" in a green tint, with a hairline
between them and no icons. "Keep editing" is centred below.

**Create menu colors (row 194).** Clip tile uses `#ff2d55` (rose pink, not
`#ff3b30`). Poll tile uses `#34c759`. "Create an event" row uses `#ff2d55`.

## Departures (Pass 3 fix turn 2, rows 186–194)

**Shared toggle knob fix (rows 170, 176, 178, 188).** The `.hit-44::after`
pseudo-element (44×44 touch-target expander) was sharing the `::after` slot
with `.c07-toggle::after` (the white knob), so the knob inherited `min-width:44px`
and `min-height:44px` and poked out of its 31px track. `.c07-toggle::after` now
sets `min-width:0;min-height:0` so the knob stays 27px inside the track at all
themes and sizes. This fixes the knob on every screen that uses the toggle:
`create-share` (170), `voice-review` (176), `details-anon-on` (179),
`create-poll` (187) and `create-voice` (188).

**Keyboard as translucent glass (row 186).** The keyboard is no longer a flat
`#1c1c1e` block with an empty field and three key rows. It now fills the full
300px to the bottom as translucent dark glass (`linear-gradient(to-b,
rgba(0,95,103,.85),rgba(32,57,67,.92))` with `backdrop-filter:blur(8px)`), so
the gradient shows through. It has a suggestion strip ("I  The  Today"),
lowercase keys, shift and delete keys, a 123/space/green-return bottom row, and
an emoji+mic row. The background dots row moved onto the keyboard top edge
(above the suggestion strip).

**Voice title and darker gradient (row 188).** Added the centred bold-white
"Voice" title at the top (same style as "New poll"). The background gradient
darkened from `#152538→#132745` to `#101317→#0f1826` (near-black navy) to match
the design. The mic is now a bright red `#ff453a` filled 68px circle with a
white glyph, on a 96px dark-red halo.

**Gallery header fix (row 189).** The header uses `.c07-gal-nav` (not the
generic `.c07-nav`) so Cancel sits green-left, "Recents" + chevron centred in
bold ink, and Next green-right, all below the top edge. The grid gaps and
edge-to-edge layout from the previous fix turn are unchanged.

**Uploading/posted header rebuild (rows 190, 191).** The header padding changed
from `0 16px` to `10px 16px` so the avatar sits below the top edge (y~56–104
CSS). The green "GSU Connect" pill is replaced by a green rounded-square app
mark (`LogoGlyph`) plus bold-ink "GSU Connect" text. The seg tabs use a
`::before` underline (avoiding the `.hit-44::after` pseudo-element conflict)
with a 4px green bar under "For You", grey bold Connections/Campus, and a
hairline below the tabs. The Registry ring now shows a white columned-building
crest glyph (`CrestGlyph`) instead of "GSU" text. The dock Home tab gets a
light-grey pill with a green house icon and green "Home" label.

**191 post card rebuild.** The post is no longer in a bordered rounded card.
The card loses its 1px outline, 16px margin, and 12px padding — content and
photo sit 16px from the screen edges. The photo keeps rounded corners (not
full-bleed). The post avatar is a plain round photo with no ring and no grey
square behind it.

**Discard sheet rebuild (row 192).** The backdrop is solid `rgb(153,153,153)`
in light and `#000` in dark (no Cancel button). The two action rows sit on one
grey card (`#f4f4f6` light / `#161618` dark) with red and green text and a
hairline between. "Keep editing" sits on its own white card (`#fff` light /
`#1c1c1e` dark) with green bold text.

**Content-types and create-menu sheet shape (rows 193, 194).** Both sheets are
inset 8px from the left and right edges with 40px top corner radius and flush
to the bottom (not full-width). Both have a grey grabber (36×5). The
content-types sheet has a centred "What's the difference?" title above the
rows. Sheet backgrounds are white in light and black in dark. The create-menu
sheet gained bottom padding and scroll so Drafts and "Not sure which to use?"
both render in full.

**Poll tile icon (row 194).** The Poll tile uses a custom `BarChartGlyph`
(three bars on a baseline) instead of lucide's `BarChart3` (zigzag trend arrow).

## Departures (Pass 3 fix turn 3, rows 186–194)

**186 keyboard panel and keys.** The keyboard panel gradient changed to
`rgba(32,62,66,.82)→rgba(24,24,26,.96)` so the teal background shows through
at the top and the panel darkens toward the bottom (design: `rgb(32,62,66)` top,
`rgb(32,57,67)` bottom). The key fill changed from a translucent white overlay
to dark charcoal `#1c1c1e` with white letters (design: `rgb(28,28,30)`). A
duplicate `.c07-tx-kb-key` base rule (translucent fill) was removed so the
dark fill wins.

**186 dots and suggestions.** The background-colour dots are now 33px and
positioned absolutely at the keyboard top edge so they straddle the
gradient/keyboard boundary (design: ~33 CSS px, half on gradient, half on
keyboard). The suggestion strip is now a flex row with three equal children
("I", "The", "Today") spread across the width, each with a tick underline
(`::after`, 18×2px, 40% white).

**186 bottom row.** The emoji and mic icons moved out of the key grid into a
dedicated `.c07-tx-kb-safe` row: emoji button bottom-left, mic button
bottom-right, no button background (design: plain icon buttons at the edges).

**188 voice title and waveform positions.** The title, timer, recording pill,
and waveform are now positioned with `position:absolute` at the design's
y-coordinates: title ~80 CSS, timer ~230 CSS, "Recording…" ~305 CSS,
waveform ~380–515 CSS (design frame 780×1688 = 2× CSS). Previously they were
stacked too high, colliding with the title.

**190/191 header avatar.** The header `min-height` increased from 44px to
64px so the 44px avatar fits below the top edge without overflowing. The
avatar is now a plain round photo (`.c07-up-avatar-plain` with an `<img>`)
with no green ring (design: plain 44px round photo, no ring).

**190 tab spacing and underline.** The tab row changed from `gap:8px` packed
left to `justify-content:space-between` with `flex:1` on each tab so the three
labels spread evenly across the width. The underline is now a
`background-image:linear-gradient` on the `.on` tab — 70px wide, 4px tall,
centred at the bottom (design: ~70 CSS px wide, centred on the label). The
`::before` pseudo-element approach was abandoned because the CSS template
literal's `\\n` escapes break pseudo-element parsing.

**191 header removed.** The `UpHeader` component is no longer rendered on row
191 — the toast ("Posted to your connections") occupies the top slot
(design: 191 has no header row).

**192 discard action alignment.** `.c07-disc-action` changed from
`justify-content:center` to `justify-content:flex-start` with `padding:0 16px`
and `text-align:left` so the "Discard post" / "Keep editing" labels are
left-aligned (design: left-aligned with 16px padding).

**193 content-types sheet geometry.** The sheet top moved from a `max-height`
bottom sheet to an absolute `top:235px` position, matching the design's sheet
top at ~206 CSS (~24% down). Row `min-height` increased from 75px to 90px
(design: row separators 90 CSS apart). Bottom padding increased to 130px for
the design's ~126 CSS white space below the last row.

**194 create-menu sheet geometry and tile/row sizes.** The sheet top moved to
absolute `top:166px`, matching the design's ~146 CSS. Tile icons, labels,
row icons, and row text sizes all increased to match the design's larger
touch targets. The sheet remains scrollable so Drafts and "Not sure which to
use?" are reachable below the fold (design: frame cuts off at "Post a
notice").

## Departures (Pass 3 fix turn 4, rows 186–194)

**186 keyboard panel height and key geometry.** `.c07-tx-kb` height set to
313px (design: 313 CSS). Key rows set to 44px height with 12px gap (design:
44px keys, 56px row pitch). All three duplicate `.c07-tx-kb-key` base rules
updated so the dark fill renders correctly (design: `rgb(28,28,30)` for letter
keys, `rgb(63,84,87)` for shift/backspace/123, `rgb(41,209,137)` for return).

**186 dots positioning.** Dots moved up to straddle the panel top edge —
top at −8px relative to the keyboard (design: dots centred on the
gradient/keyboard boundary, ~8px above the panel top). Dot spacing tightened
to ~41px centre-to-centre (design: 40.8px). The z-index that placed dots above
suggestion labels was removed.

**186 suggestion strip.** The suggestion labels ("I", "The", "Today") are now
absolutely positioned at design x-coordinates (70, 175, 303 CSS). The
`::after` underlines were removed and replaced with two 1.5px vertical tick
marks (`.c07-tx-kb-tick`) at x 134.7 and 262, positioned below dots 2 and 5
(design: ticks at x 134.7 and 262, y 553..574).

**188 X button.** The close (X) button moved from y 24 to the title line —
inline `top` changed from 12 to 67px so the 25px circle sits on the "Voice"
title row (design: X circle at y 67..92 on the title line).

**188 voice element positions.** Title `top` → 72px, timer `top` → 223px,
"Recording…" subtitle `margin-top` → 23px, waveform `top` → 361px with
height 77px, mask pill `top` → 484px (design: title 72..84, timer 223..265,
recording 298..310, waveform 361..438, mask pill 484..537).

**188 mask pill width.** Pill width set to 240px with `box-sizing:border-box`
and increased horizontal padding so it stays on one line (design: 222 CSS
wide, single line).

**190 posting card order.** The posting card (`.c07-up-card-190`) moved above
`<UpRings />` in the JSX so the visual order is: brand header, tabs, card,
rings (design: card at 157..230, rings start at 257). Card height set to
73px. A seg tab row (For You / Connections / Campus) was added between the
header and card, matching the design's tab spacing.

**191 tab row and avatar.** The seg tab row (`.c07-up-seg` + `.c07-up-seg-line`)
was added between the toast and `<UpRings />` (design: tab labels at
112..137, green underline at 137..143). The post avatar replaced with a plain
photo circle (`.c07-up-avatar-plain` at 46 CSS) — no green story ring
(design: plain 46px photo circle).

**192 discard action alignment.** `.c07-disc-action` padding set to `0 24px`
and `.c07-disc-card` left/right set to 8px so labels start at ~31.6 CSS
(design: 24px padding inside the card).

**193 subtitle line-height.** `.c07-ct-sub` line-height set to 1.15 (design:
17.3px line pitch, not 1.4). Clip subtitle constrained to 2 lines.

**194 tile and grid geometry.** `.c07-cm-tile` height set to 110px with
`box-sizing:border-box` (design: 110px tiles). Grid padding and gap adjusted
so tiles start at ~203 CSS. Row titles (`.c07-cm-row-title`) font-weight set
to 400 (design: regular weight, not 600).

## Rebuilding

```bash
# design plates (design renderer on :3111)
node comparison/tools/signup/design2.mjs <id>
node comparison/tools/signup/design2.mjs <id> &dark

# app captures (app dev server on :3023, mock Supabase on :54322)
BASE=http://127.0.0.1:3023/ MOCK_URL=http://127.0.0.1:54322 \
  node comparison/tools/create/batch-create.mjs all

# six-panel sheets
python3 comparison/tools/signup/sheet.py \
  design/<id>.png design/<id>-dark.png \
  app/<row>-<id>-375.png app/<row>-<id>-375-dark.png \
  app/<row>-<id>-320.png app/<row>-<id>-320-dark.png \
  sheet/<row>-<id>.png

# PDF
python3 comparison/design-vs-app/build.py /tmp/s.html
node comparison/design-vs-app/build.mjs /tmp/s.html comparison/design-vs-app/design-vs-app.pdf
```

The CURATED entries for all thirty-one rows (15 Pass 1 + 16 Pass 2) live in
`comparison/design-vs-app/build.py`.
