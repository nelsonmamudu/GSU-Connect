# Chapter 02 · Sign in & Sign up — the real build beside the design

Chapter 02 has 60 design screens. This folder starts at the guest end of it —
screens 6, 7 and 8 — because they are the ones Chapter 01's "Just looking
around" door opens, and because their migration (`20261338`) is already applied.
Every capture comes from the running app (`npx vite`, `src/` at the commit
printed at the bottom of this file), not from a mock-up.

```
design/         the design's own screen, cropped to the phone (390 × 844)
app/            GSU Connect, captured at 375 and 320, light and dark
app/*-sheet.png design + the four captures in one strip (the image in the PDF row)
```

## What each screen is

| # | Screen | Built in | State today |
|---|--------|----------|-------------|
| 6 | Just looking around · guest view | `src/components/auth/GuestScreens.tsx` → `GuestHome` | Built. Reads the real public feed; skeleton, empty and failed states. |
| 7 | Just looking around · sign-in gate | `src/components/auth/GuestScreens.tsx` → `GuestGateSheet` | Built. Opens from a post, an action glyph or the dock; names what was tapped. |
| 8 | Share link · opened signed out | `src/components/auth/LoginLookup.tsx` → `LoginLookup` | Built. A `?post=` link lands here when there is no session; after signing in the app opens the post. |

Screens 9 onward (sign-in, recovery, the six-step sign-up, the waiting room)
follow in this chapter, in the design's order.

Nothing in this folder sits behind a feature switch. `src/config/features.ts`
was not touched. No new migration: screen 6 and 8 read what `20261338` already
grants `anon`, and nothing here writes.

## How it was captured

- 375 × 844 and 320 × 640, `prefers-color-scheme` light and dark, device scale 2.
- Signed out: `/auth/v1/**` answers 401 and no session is in storage.
- The guest screens were reached by pressing "Just looking around" on Get
  started — the button a thumb presses — not by forcing a state; screen 8 was
  reached by loading `/?post=<uuid>` the way a WhatsApp link arrives.
- The feed answers with two approved, named posts, which is exactly what the
  applied policy returns. Loading, empty and failed are captured as separate
  real states (`6-guest-home-loading`, `-empty`, `-error`), and a removed or
  non-public post on screen 8 is captured on its own (`8-login-lookup-missing`).
- No number on any of these screens is invented. The share preview cannot read
  reaction or comment counts as an anonymous reader, so its sentence names the
  members' area instead of quoting the design's `84` and `1.2k`.

## Deviations written into the PDF

- **6 · initials, not faces.** The design's cards carry a photo. `confessions`
  stores no author photo, and the signed-in feed draws the same initials avatar,
  so the card reuses it rather than inventing a face.
- **7 · the sheet opens over the real feed.** The design draws it over a
  placeholder skeleton; the app opens it over the screen the tap happened on.
- **8 · the note keeps its shape, not its figures.** See above.
