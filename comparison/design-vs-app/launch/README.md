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
   the design brand's two-ring glyph. Ours holds the GSU Connect cap
   (`BrandCap`, `src/components/ui/brandPaths.ts`) — our own logo, as required.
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

## Round 31 — the mark goes back

The supplied tile was reverted: the splash, the welcome hero, the Get started
hero and the login-lookup header hold the GSU Connect cap again
(`BrandCap`, `src/components/ui/brandPaths.ts`), drawn white on the green
squircle and green on the white tools tile. Screens 1–5 were captured again at
375 × 844 and 320 × 640, light and dark, from the reverted build; screens 2–4
carry no mark and are unchanged, but were shot in the same pass so the strips
and the PDF rows stay one run.

## Round 32 — the app was never drawing its own face

Screens 1–4 were measured again at one shared viewport — the design's inner
screen and the app's, both 390 × 844 at device scale 2, both themes, nothing
rescaled — and then element by element out of the DOM. The biggest difference
found is not on any of the four screens. It is in the font stack.

`--font-sans` and `--font-display` read `-apple-system, BlinkMacSystemFont,
"SF Pro Text", "SF Pro Display", Inter, "Segoe UI", system-ui, "Instrument
Sans", sans-serif`. **`Inter` is not a face this app ships** — no `@font-face`,
no link, no file in `public/fonts` — and it sat *before* `system-ui`, while the
self-hosted brand face sat *after* it. On Apple the stack stops at SF Pro, which
is the intent. Everywhere else the first family that actually exists is the
generic, so the app printed the platform default and never once printed its own
face — on Android, on Linux, and in every capture in this book before this
round. Measured at 700/36 on `GSU Connect verifying campus`: the design's InterV
550 px, Instrument Sans 536 px, this platform's default 624.5 px. The captures
were running 13.5 % too wide; the app's own face is 2.5 % narrow against the
design. The fix is order, not a new file — `"Instrument Sans"` takes the dead
`Inter` slot and the generics go last, which is what `--sans` above already did.
`src/styles/tokens.css` is the only stylesheet touched.

Mean absolute pixel difference, design against app at 390 × 844, before → after:

| screen | light | dark |
|--------|-------|------|
| 1 splash | 8.3 → **6.9** | 8.3 → **6.9** |
| 2 your people | 12.8 → **10.6** | 8.9 → **6.8** |
| 3 anonymous | 86.0 → 81.9 | 66.2 → 60.5 |
| 4 campus | 16.7 → **12.6** | 12.7 → **8.8** |

Two screen defects came out of the same pass, both fixed:

- **Screen 2's pink heart was drawn 40 % big**: `size={16}` with
  `transform: scale(1.4)`, so 22.4 px where the design draws 16. The scale is
  gone. The chip box was already the design's (152 × 37 against 149.5 × 37) and
  the orange Flame was already 16, so nothing else moved.
- **Screen 3's reaction chips printed boxes.** `🔥` and `💀` came out as empty
  rectangles, because a raw emoji in the text is whatever colour font the host
  happens to have — and this host has none. The chips now use `NotoEmoji`
  (`src/components/ui/NotoEmoji.tsx`, the app's own convention in `ChatsView`
  and `ConfessionsView`, art shipped in `public/noto-emoji/`) at 15 px, which is
  the art the design's frame shows.

Row 3 stays high for the reason already written in deliberate difference 2: at
390 the design's own two cards run 148 px past its 480 px visual block and print
over its headline and its body copy — visible in `design/3-welcome-anonymous.png`
and in any re-render of `onb-2`. The app keeps the same cards, the same copy,
the same indigo and the same pill on one line (307 px against the design's 311),
and scales the block 0.9 to keep the copy readable. Matching the pixels there
would mean shipping the collision.

What is left on rows 1, 2 and 4 is now only two things, both measured: the glyph
shape of Instrument Sans against InterV, which is worth about 4 points of the
mean and shows up as the text rows and nothing else; and the design frame's own
iOS chrome — a 9:41 status bar and a home indicator the app does not draw. The
DOM agrees elsewhere to about 2 px: the 112 × 112 mark tile with a 420 px bottom
inset on screen 1; the collage boxes and the chips at y 328 and y 378; dots at
x 172/185/211, y 518.6 and a 342 × 52 button at y 758 on all three intros;
screen 4's rows at x 20 y 269 350 × 81 and x 20 y 362 350 × 72 with the 44 px
green tile at 14 px radius and the gold tick inline in the Registry title.

Screens 1–4 were then captured again at 375 × 844 and 320 × 640, light and dark,
by `batch-rows.mjs`, and the four sheets and the PDF rebuilt from them.

**This changes the type in every other chapter's app captures too** — rows
outside this chapter were shot while the stack still fell to the platform
default, and they were not re-shot here. A full re-shoot from this commit is a
pass of its own, and it is worth doing, because the difference runs through the
whole book rather than one screen.

## What is left

- Chapter 02: the full guest view (screens 6–8) — header, tabs, the real public
  feed, the shared-link signed-out screen.
- A book-wide re-capture from this commit, so every app panel is printed in the
  app's own face (round 32).
- Nothing else in screens 1–5. The real-device pass is the only check left.
