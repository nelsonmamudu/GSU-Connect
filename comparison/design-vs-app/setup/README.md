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
