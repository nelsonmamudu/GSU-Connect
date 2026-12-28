# Chapter 04 — Home and the post menu (design 69–111)

43 design rows. Nine of them ship with a fresh capture; the other 34 are written
down honestly in the PDF, row by row, as **not built** or **partly there** rather than
guessed at.

## What this chapter changed in the app

| File | Change |
| --- | --- |
| `src/components/shell/PulseView.tsx` | Setup flow re-entered from the feed (`setupStart: FeedSetupStep \| null`, closes back into the feed and marks setup done); `connections` / `connectionNames` read from the device's setup list and joined to `approvedUsers`; the gold **Notifications are off** banner from design 67 above the tablist, with the exact per-platform settings path; the Connections empty state with its door back into setup (design 96). |
| `src/components/ConfessionsView.tsx` | `onlyAuthorNames?: string[]` — Connections is the same feed filtered to the people you connected, post ids of your own always kept. |
| `src/lib/pushBanner.ts` | `shouldShowPushBanner`, a 7-day snooze (`gsu:push-banner-snoozed`) and `pushSettingsPath()` (iOS, Android, desktop Chromium, Firefox, Safari). |
| `src/components/MomentsStrip.tsx` | The strip's own ring was a 64 px avatar inside a 58 px box and its label truncated to “Your mom…”. Ring downsized to 54 px and the label no longer truncates. |

## The nine captured rows

Each folder holds `69-foryou-375.png`, `…-375-dark.png`, `…-320.png`, `…-320-dark.png`
and the side-by-side sheet (1733 × 754) the PDF embeds.

| Row | Design | Capture |
| --- | --- | --- |
| 69 | `home-foryou` | Feed rebuilt: chrome, tabs, moment strip, real TODAY card from an `events` row, named + anonymous posts |
| 70 | `home-foryou-anon` | The anonymous card in place in the merged feed |
| 71 | `home-following` | Connections filtered to connected authors |
| 72 | `home-campus` | Campus, honest empty state |
| 73 | `home-loading` | Skeleton |
| 78 | `post-menu` | The anchored menu a 430 ms press opens |
| 80 | `report-reasons` | Report sheet over the feed |
| 96 | `home-empty-following` | Connections with nobody in it + “Connect people” |
| 109 | `feed-ends` | “You're all caught up. Go to class.” |

Devices: 375 × 844 and 320 × 640, `deviceScaleFactor: 2`. Light and dark.

## Deferred, and why it is written in the PDF instead

- **All of the post body types** (multi-image 86, video 87, voice note 88, quote/reshare
  93/94): a confession carries one `mediaUrl`; there is no carousel, no `<video>` in the
  feed and no parent id. These are schema work.
- **Report follow-through** (81 self-harm branch, 82 thanks screen, 83 block): none of the
  three exists. 81 is the one that matters — a self-harm report today is filed with the
  plain sheet and nothing different is said.
- **Sponsored card** (95): built, behind `sponsored_posts`, dark at launch.
- **Departments** (104–106) and **hashtags** (103): no department scoping, no tag view.
- **Feed ranking / new-posts pill / exam mode / offline strip** (74–77, 108, 110): the feed is
  newest-first with the anonymous spacing rule, refetched on pull.

## Budget

Zero headroom by design: CSS 43,007 B of 43,008 B gzip, JS 200.0 / 200.0 KB. Every addition
here was paid for by removing something (the old throwaway `bumpConnections` state, the
`setupOpen` boolean, and one redundant utility class in the strip).

## Round 33 — re-shot from the fixed font stack (rows 69–113)

Rows 69–73 came from `batch-setup.mjs`, rows 74–113 from `batch-feed.mjs`: 152 capture files
replaced, 38 sheets rebuilt with the design panels carried over pixel for pixel. Two rows
failed on the first pass and were re-shot in isolation — row 110 tripped its own state guard
(`Top is not the default the Book asks for`) and row 89's light 375 pass never wrote a file —
both pass now. `home-following` embeds `71-connections-*`, which no door writes, so it was
refreshed from the door's current `71-following-*` capture for the same tab (documented in
`comparison/design-vs-app/recapture-2026-12-28.md`, together with the ten home sheets whose
committed panels already disagreed with their own committed captures before this pass).
