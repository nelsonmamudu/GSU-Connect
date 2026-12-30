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

## Deliberate differences added by the row-5 review (round 34)

5. **Text colour roles (final).** The Book draws secondary copy as iOS secondary label —
   `rgba(60,60,67,.62)`, which composites to `#86868A` on white (3.4:1) — and its accent
   text as `#00875A`. The app prints `--ink-2 #5F6367` (7.0:1) and `--brand #007A51`
   (5.38:1) instead, because RULE 2 of `src/styles/tokens.css` keeps every text role over
   WCAG AA and `tests/palette.test.ts` enforces it. Both are one deliberate step deeper
   than the drawing, in both themes, and the dark accent matches the Book exactly
   (`#2BD68C`). The headline colour differs the same way (`--ink #0B0F0D` vs the Book's
   pure `#000000`).
   **Decided final by Igwee, 2026-12-29:** the app keeps these contrast-safe colours.
6. **No global −0.012 em.** The Book's `.gc` root sets `letter-spacing: -0.012em`, so every
   line on its frame carries −0.192 px at 16 px. The app carries tracking per type role
   (`.t-title -0.028em`, `.t-t1 -0.022em`, …) and leaves body/label roles at `normal`. It is
   a whole-app rule, not a screen's; changing it here would move every other app panel in
   the book by a fraction of a percent while leaving their captures stale, so it is measured
   and logged instead (see round 34).
   **Decided final by Igwee, 2026-12-29:** the app keeps per-role tracking. No global rule.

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

## Round 33 — the book-wide re-shoot touched row 5 only

Round 32 re-shot screens 1–4; the other 210 app panels in the book were still printed in the
platform default. They were re-shot from `8d6d7fb` through the chapter doors
(`comparison/design-vs-app/recapture-2026-12-28.md`), and screen 5 was re-shot with them.
Screens 1–4 were deliberately left alone, so the clean stacked `onb-2` cards and the cap mark
on the splash survive unchanged, and their tiles are the ones already on the site.

## Round 34 — Get started, reviewed detail by detail

One screen, the Book's page 5 (`auth-welcome`, "Get started"), compared element by element at
one shared viewport — 390 × 844, both sides, both in the same face so the geometry is not
blamed on the type — and then in the four captures the door writes.

**What already matched, measured:** the 104 px mark tile at x 143 / y 162.5 in both themes
with the design's own radius (size × 0.27 = 28) and its own shadow string, the 64 px glyph
against the design's 64.5; `GSU Connect` at 34/700, −0.04em, y 286.5, 205 px wide against the
design's 206; the wash — sampled at device rows 30/160/400 it reads (225,241,235),
(228,242,236), (230,243,238) on the Book's frame and (227,242,236), (228,242,236),
(230,243,238) in the capture, and in dark (6,33,21/18) against (6,33,22/19), i.e. the same
`rgba(0,135,90,.12)` / `rgba(43,214,140,.16)` wash; `Create account` at x 20 y 612.5 350 × 52,
17/600 on `#00875A`; `I already have an account` at y 674.5 on the design's
`rgba(120,120,128,.12)`; `Just looking around` at y 736.5, 15 px; the legal line at y 773,
12 px over 16.5, 37 px tall in both. Copy is word for word the Book's, including
"Independent product, not affiliated with GSU". The three doors were driven and land where the
state notes say: Create account → the role/details step ("Your details · STEP 1 OF 3 ·
Student/Staff"), I already have an account → "Welcome back · Sign in with your matric number
or staff ID", Just looking around → the read-only preview ("You're looking around. Join to
like, chat and post.").

**What differed, and the fix:** the line under the wordmark. The app carried `px-6`; the
sentence measures 335 px in the app's own face, so the **375 capture broke it across two
lines** ("The social network of Gombe State / University") while the Book's frame keeps one.
`GetStartedScreen` now insets it `px-4`, which keeps one line at 390 and at 375 and still
keeps the 320 capture off the glass. Re-shot through the door: at 375 the subtitle band prints
at device rows 697–720 against the Book's 696–720, the hero block sits on the Book's own
y-coordinates (title 286.5, line 341.5, one line), and the 320 pair came back
**byte-identical** — the wrap there is arithmetic, not styling, so only the two 375 files
changed and only those two tiles were re-cut.

**What was not touched, with the reason:** the design's `Page` draws a fake status bar, the
Dynamic Island and a home indicator, and pushes its content down 54 px; the app draws its own
chrome, so it reproduces the 54 px inset and lets its wash reach the top of the frame — which
is why rows 1–4 were approved on the same convention, and why the content lines up to 0.2 px.
The AA colour roles and the missing global −0.012 em are logged as deliberate differences 5
and 6 above; the first is test-enforced, the second is an app-wide type rule that belongs in a
pass of its own, not smuggled into one screen.

## What is left

- Chapter 02: the full guest view (screens 6–8) — header, tabs, the real public
  feed, the shared-link signed-out screen.
- ~~A book-wide re-capture from this commit~~ done in round 33, and screens 1–5 reviewed
  detail by detail in round 34.
- The 99 rows in chapters 07–25 and the 15 check-in rows still carry pre-fix panels: their
  capture harnesses are positional (phone-7way) or were scratch files (check-in), listed with
  reasons in `comparison/design-vs-app/recapture-2026-12-28.md`.
- The global −0.012 em, if it is ever wanted, is one base rule and a whole-book re-shoot.
- Nothing else in screens 1–5. The real-device pass is the only check left.

## Locked decisions (Igwee, 2026-12-29)

These are final. No later pass re-opens them.

1. **Text colours stay as the app has them.** `--ink-2 #5F6367`, `--brand #007A51`
   and `--ink #0B0F0D` are kept; deliberate difference 5 is final.
2. **Letter spacing stays per role.** There is no global -0.012 em; deliberate
   difference 6 is final.
3. **`onb-2` keeps the clean stacked cards.** The overlapping Book layout is
   rejected for that screen; the exception is final.
4. **The cap logo stays.** Splash, welcome hero, Get started hero and login-lookup
   header keep the GSU Connect cap (`BrandCap`); the exception is final.
5. **Row 31 shows the real department list.** The app keeps the real GSU
   departments, not the Book's 2-item fixture; the exception is final.
