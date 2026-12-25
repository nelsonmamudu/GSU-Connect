# Chapter 01 · Launch & Welcome — the real build beside the design

Screens 1–5 of *Design against the app* (pages 4 and 5), plus the guest door that
screen 5 has to open. Every capture comes from the running app
(`npx vite`, `src/` at the commit printed at the bottom of this file), not from a
mock-up.

```
design/        the design's own screen, cropped to the phone (390 × 844)
app/           GSU Connect, captured at 375 and 320, light and dark
app/*-sheet.png  design + the four captures in one strip (the image in the PDF row)
```

## What each screen is

| # | Screen | Built in | State today |
|---|--------|----------|-------------|
| 1 | Splash | `src/components/launch/LaunchFlow.tsx` → `SplashScreen` (also the `BootScreen` fallback) | Built. Held 700 ms, then Welcome (first run) or Get started. |
| 2 | Welcome 1 · Your people | `WelcomeIntro` slide 1 | Built. Swipe, dots, Skip, Continue. |
| 3 | Welcome 2 · Anonymous | `WelcomeIntro` slide 2 | Built. |
| 4 | Welcome 3 · Campus | `WelcomeIntro` slide 3 | Built. Last slide's button is Get started. |
| 5 | Get started | `GetStartedScreen` | Built. Create account → sign-up, I already have an account → sign-in, Just looking around → guest. |
| 6 | Guest home | `GuestHome` | Entry built, the full guest shell is Chapter 02. Needs migration `20261338`. |
| 7 | Guest gate | `GuestGateSheet` | Built. Opens from a guest post. Chapter 02 finishes the guest flow. |

Nothing in this chapter sits behind a feature switch. `src/config/features.ts`
was not touched.

## How it was captured

- 375 × 844 and 320 × 640, `prefers-color-scheme` light and dark, device scale 2.
- Signed out, with `/auth/v1/**` answering 401 and no session in storage, so the
  launch flow is what a real first-run visitor sees.
- The intro screens were reached by pressing Continue, not by forcing a state:
  each capture is the state a thumb produces.
- Guest captures: row 6 (`6-guest-home`) was taken with the feed answering
  exactly what today's policies allow — nothing — so it shows the honest empty
  state. Row 7 (`7-guest-gate`) needs one post to tap, so the harness answers the
  two sample posts in the capture script. Migration `20261338` is **written and
  not applied**; until Buffy applies it, a guest sees row 6's empty state.

## Round 7 — the three visual corrections

Design page 4 is the truth for screens 2, 3 and 4. This round closed the three
gaps the review named, and nothing else:

- **Screen 2 now uses the design's own photographs.** `p11.jpg`, `p8.jpg` and
  `p7.jpg` are lifted straight out of the design's asset folder
  (`finalize-social-media-uiux.zip` → `src/assets/img/`) and ship as
  `public/launch/people-1.jpg`, `people-2.jpg`, `people-3.jpg`. The boxes, tilts
  and the 30 px drop on the right card are the design's, and the two pills sit at
  the design's `right-8 / top-250` and `left-8 / top-300`. Nothing in row 2 is
  unavailable, so the row lists no missing asset.
- **Screen 3 carries the design's card furniture.** Each card has the 44 px
  quote mark in white/15, the design's counts (214 / 98 / 41 / 36 and
  402 / 98 / 41 / 36), the design's own reaction glyphs and the round comment
  mark, and the design's insets — a 20 px page margin with 12 px on each card and
  the second card 24 px further in. The cards stay 20 px shorter (see 2. below).
- **Screen 4 is the design's green.** The check-in tile is `#34c759` in light and
  `#30d158` in dark, with a white tick, as the design draws it — not the dark
  brand green the first build used. The Registry row sits in the design's gold
  gradient ring (`#ffd45c → #f5a300 → #ff8a00`) with a surface gap around the
  dark landmark tile, carries the gold filled Verified tick, and the +10 pts pill
  is the design's accent badge (`bg-brand-soft`, `text-brand`, 11/700 uppercase).

The four items below are unchanged and still stand.

## Round 8 — three fixes on screens 3 and 4

- **The anonymous block scales with its pill.** Each intro slide now measures its
  own copy: the block is the design's 480 px, or taller when the copy needs it,
  and the whole thing — cards, dots line, "Identity sealed" pill — is scaled as
  one piece with 8 px of air above the dots row. At 320 × 640 the pill used to
  be cut off by the dots and the headline; now it is fully visible in both
  themes. At 375 × 844 nothing is scaled.
- **The cards carry the design's last two details**: the `...` menu dots to the
  right of the department line, and the 190 px mask watermark at the bottom-right
  corner in white/0.07, rotated −14°, under the reactions.
- **The Registry tick is a seal, not a ribbon.** The app's icon set draws
  `BadgeCheck` as a medal and ribbon; the design draws a filled scalloped seal
  with a white tick, so the seal is drawn here (`VerifiedGold`) in the design's
  gold (#f5a300 light, #ffc233 dark). The check-in row's gap is 2.5 and the +10
  pill is 6 px padded, which keeps "Attendance streak · 9 classes" on one line at
  375 as the design has it.

The stylesheet was 101 bytes over its 42.0 KB budget with nothing visible to cut,
so the legacy alias tokens nothing reads were removed from `styles/tokens.css`:
the old `--r-*` radius aliases, the `--sh-hero`/`--sh-pop` shadows, and the
`--deep`/`--blue`/`--purple`/`--orange`/`--card2`/`--incoming`/`--out-a`/`--out-b`/
`--ga`/`--gb` copies. The built CSS is identical rule for rule — the removal only
drops `:root` declarations no rule reads. `--sh-card` and `--shadow-card` stay,
because the shout and connect cards use `shadow-card`.

## Deliberate differences from the design

1. **The mark.** The design's splash tile, welcome hero and Get started hero hold
   the design brand's two-ring glyph. Ours holds the supplied GSU Connect tile —
   a speech bubble, a cap and the gold tassel — cropped from the designer's
   sheet by `scripts/make-brand-assets.py`. Nothing is redrawn: screens 1 and 5
   crop the sheet's white-tile ("green splash") cell, which is the same drawing
   the launcher, the favicon and the in-app hero all come from.
   The tile follows the ground it sits on: the light art on white and pale
   mint, the mint-on-black art on `html.dark` (Get started), and the white art
   on the green launch wash in both themes (splash). One `--brand-tile` token
   carries the swap, so no screen picks its own icon.
2. **Screen 3's cards are 20 px shorter.** At 390 × 844 the design's own two
   anonymous cards run past the bottom of its 480 px visual block and print over
   its headline (visible in `design/3-welcome-anonymous.png`). The same cards,
   same copy, same 24 px radius and same indigo are drawn at 168 px each so the
   copy, the "identity sealed" pill, the dots and the button all stay clear.
3. **Short phones scale the collage.** Under ~700 px tall the design's 480 px
   visual cannot fit above the copy. Screens 2–4 keep the composition and scale
   it as one piece (`transform: scale`, `ResizeObserver`) instead of overlapping
   the headline. At 375 × 844 nothing is scaled.
4. **The Registry glyph** is drawn to the design's columns (`LandmarkGlyph`); the
   app's icon set has no landmark.

## Recaptured for the logo change (round 30)

Screens 1–5 were captured again at 375 × 844 and 320 × 640, light and dark,
because screens 1 and 5 are the two launch screens that show the mark. The
splash is now the sheet's white tile on the green wash; Get started is the light
tile on the pale band and the mint-on-black tile in dark mode. Screens 2–4 do
not carry the mark and are unchanged in the app, but were shot in the same pass
so the strips and the PDF rows stay one run.

## What is left

- Chapter 02: the full guest view (screens 6–8) — header, tabs, the real public
  feed, the shared-link signed-out screen.
- Nothing else in screens 1–5. The real-device pass is the only check left.
