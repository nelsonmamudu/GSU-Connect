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
| 9 | Sign in | `src/components/AuthScreen.tsx` → login branch, `AuthField` | Rebuilt. The design's words, labels and foot over the working `signInUser` path, with the installed app's biometric door beside it. |
| 10 | Sign in · typing | same | Focus ring, a 13 px reassurance line, Return moves on, the foot lifts above the keyboard. |
| 11 | Sign in · wrong password | same, `submitLogin` | The app knows which half failed and says so; no server string reaches the screen. |
| 12 | 'Are you a person?' check | `AuthScreen.tsx` → `HumanCheck` | Built, behind `security_captcha_enabled` — **off at launch**. |
| 13 | Signed out by the system | `AuthScreen.tsx` alert + `authService.takeSignOutWasAsked` | Built. A session that ends on its own says so; the ID is pre-filled. |
| 14 | Biometrics prompt | `AuthScreen.tsx` → `FaceIdCard`, `src/lib/biometrics.ts` | Built for the installed app only, and only where the phone offers a biometric check. The name is the phone's: Face ID, Touch ID, fingerprint, face check. |

Screens 15 onward (App Lock, recovery, the six-step sign-up, the waiting room)
follow in this chapter, in the design's order.

## Switches and migrations touched by 9–14

- `security_captcha_enabled` — **new key, off at launch**. Registry entry,
  seed row in `20261324` (the list the test reads), and a new migration
  `supabase/migrations/20261339_security_captcha_switch.sql` that adds the row
  to a database that already ran `20261324`. **Written and not applied.** Its
  down file is in `supabase/rollbacks/`. The screen is drawn and wired; nothing
  scores its answer yet, which is exactly why the switch stays off.
- No other switch changed, and nothing was deleted.

## How it was captured

- 375 × 844 and 320 × 640, `prefers-color-scheme` light and dark, device scale 2.
- Signed out: `/auth/v1/**` answers 401 and no session is in storage.
- Screen 9's strip is taken with `?faceid=1` so the installed app's biometric
  door is on the shot; screens 12 and 14 use the feature-flag and biometric
  states their own rows describe.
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

## Round 31 — the mark goes back

The supplied tile was reverted: screen 8's header chip is the GSU Connect cap
again, white on the green gradient tile. Screens 8, 9, 12 and 14 were captured
again at 375 × 844 and 320 × 640, light and dark, from the reverted build.
Screens 9, 12 and 14 carry no mark; they were shot in the same pass so the
strips and the PDF rows stay one run.

## Deviations written into the PDF

- **6 · initials, not faces.** The design's cards carry a photo. `confessions`
  stores no author photo, and the signed-in feed draws the same initials avatar,
  so the card reuses it rather than inventing a face.
- **7 · the sheet opens over the real feed.** The design draws it over a
  placeholder skeleton; the app opens it over the screen the tap happened on.
- **8 · the note keeps its shape, not its figures.** See above.
- **9 · the biometric door is the installed app's.** The design draws a Face ID
  button on the web screen too, but a browser tab cannot ask the phone for a
  face, so the website never shows it. Inside the installed app it appears
  beside Sign in and opens screen 14, and its label is the phone's own name for
  the sensor — "Sign in with Face ID" or "Sign in with Touch ID" on iPhone,
  "Sign in with fingerprint" on Android, "Sign in with face check" where the
  sensor recognises faces only. The strips are captured with `?faceid=1`, the
  exact state an installed app supplies.
- **9 · email still signs in.** The design says "matric number or staff ID";
  the label says that, and an address on file keeps working, because accounts
  created before the ID-only wording exist.
- **10 · no OS keyboard in the strip.** The captures are a desktop browser, so
  the keyboard's own half is drawn by the phone. What the app does is shrink the
  form by the keyboard's height (`visualViewport`), which the pinned foot shows.
- **11 · the count is the real one.** "2 tries left" is the third attempt, not a
  fixed string: the line counts down from five and the server's own limit ends
  the countdown with "Too many attempts".
- **12 · the check is a gesture, not a proof.** A slide shows a person is there;
  nothing server-side scores it yet, so the screen ships dark. The capture
  answers the switch on, which is the same read an admin flip produces.
- **13 · the backdrop is the sign-in room.** The design dims a skeleton; the app
  dims the screen the alert returns to. The captures use `?signedout=1`, the
  exact state a session that ends on its own sets.
- **14 · three misses hand back to the password.** The design draws one Face ID
  card with nothing but Enter Password beside it. The app asks the OS first
  (`verifyIdentity`, device credential allowed, so the phone may offer its
  passcode), and if the sensor is declined three times the card closes and the
  password field takes the focus. Enter Password stays one tap away throughout.
  The design's iPhone-only wording becomes the phone's own: Face ID, Touch ID,
  fingerprint or face check.

## Round 33 — re-shot from the fixed font stack (rows 6–14)

Round 32 fixed the stack, but every capture in this chapter was shot before the fix, so the
nine paired rows still printed the platform default. Re-shot with
`node comparison/tools/signup/batch-rows.mjs 6 … 14` — 36 capture files (375, 375 dark,
320, 320 dark), 9 sheets rebuilt by `comparison/tools/signup/splice.py`, which carries each
sheet's two design panels over pixel for pixel (verified identical to their `8d6d7fb` bytes).
`6-guest-home-sheet.png` and `7-guest-gate-sheet.png` also sitting in `launch/app/` are
duplicates of chapter 02's and are not what the book renders. Counts and the uncapturable
list: `comparison/design-vs-app/recapture-2026-12-28.md`.
