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

## What is left

- Chapter 02: the full guest view (screens 6–8) — header, tabs, the real public
  feed, the shared-link signed-out screen.
- Nothing else in screens 1–5. The real-device pass is the only check left.
