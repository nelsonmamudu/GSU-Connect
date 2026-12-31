# Chapter 14 — Marketplace, Ride Share & Events (design 396–449)

54 design rows (The Door Book rows 396–449, flow `market`). All 54 are built in one lazy chapter view, captured at 375 and 320 in light and dark, and every row has its six-panel sheet rebuilt. Every row had a design plate rendered from the atlas renderer, so no row was built without one.

- Branch: `code/ch14-market`, cut from `2a1aa98a`.
- Design plates: `market14/design/<row>-<id>{,-dark}.png` (108 files, rendered from the atlas).
- App plates: `market14/app/<row>-<id>-{375,320}{,-dark}.png` plus `<row>-<id>-sheet.png`, captured by `comparison/tools/market/batch-market.mjs` through the chapter's own `?market14=<id>` door, signed in as the local double's founder persona.

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/Market14ChapterView.tsx` (new) | All 54 screens in one lazy chunk, one state per screen, internal back stack, Android hardware back and toasts. |
| `src/components/Market14Base.tsx`, `Market14Screens.tsx` (new) | Shared primitives and the 54 screens. |
| `src/lib/marketDoor.ts` (new) | The 54 ids, 11 Explore-tab rows, parent map and the `?market14=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/marketMotion.ts` (new) | Chapter motion pack (Standard tier, max 480 ms) and the chapter's stylesheet injected by the lazy chunk, so first-load CSS adds 0 B. One reduced-motion twin per rule under both the OS query and `html[data-reduce-motion="true"]`. |
| `src/components/shell/MainShell.tsx` | Reads `?market14=<id>`, lazy-mounts the chapter, hides the stage and pushed layer, keeps the real Explore tab bar only on the 11 rows the frames draw with it (Explore active behind them, previous tab restored on close), removes `?market14=` on close. |
| `comparison/tools/market/batch-market.mjs` (new) | Capture driver for rows 396–449. |
| `comparison/design-vs-app/build.py` | 54 CURATED rows for Chapter 14. |

Budgets unchanged on first load: 162.2 KB JS / 41.7 KB CSS (limits 200 / 42.0). No ceiling raised.

## Switches at launch

Three feature switches in `src/config/features.ts` are **off at launch** (`defaultEnabled: false`, `atLaunch: false`). The rows are built in full and open through the door so they ship hidden and can be turned on without a rebuild.

- **`marketplace`** — rows 396–415 (Marketplace home, search, category, empty, loading, listing, seller, report, saved, sell, waiting, live, refused, my items, edit, sold, remove, boost, under-18 block, unverified block). **Off at launch.**
- **`rides`** — rows 416–433 (Ride share find, where, nobody, accepted, arrived, pay, offer, published, inbox, trip details, requested, tracking, chat, split, safety, leave, rate, empty). **Off at launch.** The prompt called this switch `rides_errands`; the real switch name in `src/config/features.ts` is `rides`.
- **`paid_tickets`** — rows 438–443 (checkout, payment failed, refund, my tickets, used ticket, cancelled event). **Off at launch.**

Rows 434–437 and 444–449 (Events home, event detail, I’m going, free ticket, owner overview, guest list, door scanner, edit event, cancel confirm, create event) have no switch in the Book; they are built behind the door only.

## Money is drawn, not live

Every price, service fee, boost charge, ticket total, refund amount and ride-share fare share in this chapter is **drawn with local state and toasts only**. Nothing is charged, no card is stored, no payout or escrow exists, no payment provider is connected, and no production SQL was written. The Boost, Checkout, Pay and refund actions change local labels and show a toast; they never move money.

## Motion (chapter tier: Standard, max 480 ms)

The chapter doc states Standard tier, not a separate expressive tier: snappy and smooth springs, micro-bounce on confirm only, no particles, longest animation 480 ms.

- Enter push: x 100 % → 0 over `DUR.smooth` (320 ms) on EASE.ios; back is reverse. Reduced twin: cross-fade 160 ms, no travel.
- Sheets slide up 320 ms on EASE.ios; alerts scale in 320 ms on EASE.standard. Reduced twins fade in only.
- Chapter patterns: buttons press with a 0.97 scale, rows tint, selection circles and chips change in 320 ms, typing caret stops under reduced motion. Toasts settle without travel under reduced motion.
- One motion system: `src/lib/marketMotion.ts`, in the lazy chunk. Old push layers are hidden while a chapter screen is open.

## Departures logged

1. **Door only, no in-app entry yet.** Every screen opens through `?market14=<id>`; the chapter view sits beside the shipped app. Wiring each row into the live app is still open.
2. **Money is drawn, not live.** See above. No payment provider, no real charge, no refund, no payout, no production SQL and no migration.
3. **Photos and post images replaced by gradients.** Listing photos, event covers and avatars use tone gradients and simple shapes because the repo has no photo assets. Text, layout and prices match the frames.
4. **Explore tab bar uses the shell's real tab bar.** The 11 rows with `hasBar` keep the real tab bar with Explore active, matching the frames; the unread badge count comes from the local fixture, not the design.
5. **Keyboard states are drawn panels.** Rows 397, 399, 417 and 447 show a static keyboard drawing that matches the iOS keyboard shape; it is not the system keyboard and its keys do not type. The fields above it show the frame text with a live caret.
6. **Maps are drawn routes.** Rows 425 and 427 show a drawn map tile with the gate pin, destination pin and dashed route; no live map SDK or location is used.
7. **QR ticket and scanner are drawn art.** Row 437 draws a QR-like code, not a live ticket token. Row 446 shows the scanner result cards as static states; there is no camera, torch or real validation.
8. **Avatar photos use initials.** Seller, organiser and guest avatars are tone circles with initials from the shared avatar component.
9. **Interface emoji removed.** The chapter copy uses no interface emoji; plain words carry the same meaning.
10. **Refused copy shortened.** The report sheet row reads the full guidance text in shorter form so it fits the row without clipping.
11. **Free-event flow does not collect money.** Event rows without the `paid_tickets` switch show free events; the paid ticket screens open only through the door.
12. **Boost price card selects locally.** Choosing 1, 3 or 7 days updates the Pay button label locally; the action toasts that money is drawn only.
13. **One item row used for collections.** Saved, listings and sold states reuse the same local item data shown in the frames; there is no store backend.
14. **Nearest icons from the project alias.** Rocket uses `Sparkles`, ticket uses `FileText`, CreditCard uses `IdCard`, Landmark uses `Building2`, Store and Banknote use `Briefcase`, BellPlus uses `Bell`, Keyboard uses `Edit3`, Split uses `SlidersHorizontal`, all from `src/components/system/icons/final.tsx`. No new icon package was added.

## Rows

| Row | Id | Name | Verdict | State of |
| --- | --- | --- | --- | --- |
| 396 | `market-home` | Marketplace | FLAG | Marketplace home. Switch `marketplace` off at launch. |
| 397 | `market-search` | Market · search (typing and results) | FLAG | Market search with keyboard state. Switch `marketplace` off at launch. |
| 398 | `market-category` | Market · one category | FLAG | Phones category with sort and filters. Switch `marketplace` off at launch. |
| 399 | `market-nothing` | Market · nothing found | FLAG | Market nothing found. Switch `marketplace` off at launch. |
| 400 | `market-loading` | Market · loading | FLAG | Market loading skeleton. Switch `marketplace` off at launch. |
| 401 | `market-listing` | Listing detail | NEW | Listing detail with seller card and safe-meetup tip. Switch `marketplace` off at launch. |
| 402 | `seller-page` | Seller page | FLAG | Seller page. Switch `marketplace` off at launch. |
| 403 | `market-report-item` | Report an item | FLAG | Report an item sheet. Switch `marketplace` off at launch. |
| 404 | `market-saved` | Saved items | FLAG | Saved items. Switch `marketplace` off at launch. |
| 405 | `market-sell` | Create listing | FLAG | Create listing. Switch `marketplace` off at launch. |
| 406 | `market-waiting` | After Publish · waiting for review | FLAG | Listing waiting for review. Switch `marketplace` off at launch. |
| 407 | `market-live` | After Publish · your listing is live | FLAG | Listing live. Switch `marketplace` off at launch. |
| 408 | `market-refused` | After Publish · listing refused | FLAG | Listing refused with reasons. Switch `marketplace` off at launch. |
| 409 | `market-mine` | My items · list | FLAG | My items list. Switch `marketplace` off at launch. |
| 410 | `market-edit` | My items · edit one item | FLAG | Edit item with actions. Switch `marketplace` off at launch. |
| 411 | `market-sold-sheet` | My items · mark as sold | FLAG | Mark as sold sheet. Switch `marketplace` off at launch. |
| 412 | `market-remove-confirm` | My items · remove listing | FLAG | Remove listing confirm. Switch `marketplace` off at launch. |
| 413 | `market-boost` | My items · boost a listing | FLAG | Boost listing with local price options. Switch `marketplace` off at launch. |
| 414 | `market-cant-18` | Not allowed to sell · under 18 | FLAG | Selling blocked under 18. Switch `marketplace` off at launch. |
| 415 | `market-cant-unverified` | Not allowed to sell · not Verified yet | FLAG | Selling blocked until Verified. Switch `marketplace` off at launch. |
| 416 | `rides-home` | Ride share · Find a trip | FLAG | Ride share find a trip. Switch `rides` off at launch. |
| 417 | `rides-where` | Ride share · type from and to | FLAG | Type from and to with keyboard. Switch `rides` off at launch. |
| 418 | `rides-nobody` | Ride share · nobody going that way yet | FLAG | Nobody going that way. Switch `rides` off at launch. |
| 419 | `rides-accepted` | Ride share · request accepted | FLAG | Request accepted. Switch `rides` off at launch. |
| 420 | `rides-arrived` | Ride share · arrived | FLAG | Arrived. Switch `rides` off at launch. |
| 421 | `rides-pay` | Ride share · pay my share | FLAG | Pay my share drawn locally. Switch `rides` off at launch. |
| 422 | `rides-offer` | Ride share · Offer a trip | NEW | Offer a trip. Switch `rides` off at launch. |
| 423 | `rides-published` | Trip published | NEW | Trip published. Switch `rides` off at launch. |
| 424 | `rides-inbox` | Ride share · Join requests | FLAG | Join requests inbox. Switch `rides` off at launch. |
| 425 | `rides-request` | Trip details | NEW | Trip details. Switch `rides` off at launch. |
| 426 | `rides-requested` | Request sent | NEW | Request sent. Switch `rides` off at launch. |
| 427 | `rides-tracking` | Trip · confirmed | FLAG | Trip confirmed tracking. Switch `rides` off at launch. |
| 428 | `rides-chat` | Trip chat | FLAG | Trip chat. Switch `rides` off at launch. |
| 429 | `rides-split` | Split the fare | FLAG | Split the fare sheet, calculator only. Switch `rides` off at launch. |
| 430 | `rides-safety` | Trip safety | FLAG | Trip safety sheet. Switch `rides` off at launch. |
| 431 | `rides-leave` | Leave this trip? | NEW | Leave this trip alert. Switch `rides` off at launch. |
| 432 | `rides-rate` | How was the trip? | FLAG | Rate the trip. Switch `rides` off at launch. |
| 433 | `rides-empty` | Ride share · no trips yet | FLAG | No trips yet. Switch `rides` off at launch. |
| 434 | `events-home` | Events | NEW | Events home. Free and ticketed cards. |
| 435 | `event-detail` | Event detail & ticket | NEW | Event detail and ticket button. |
| 436 | `event-going` | Event · I’m going | NEW | Event I am going with group chat and calendar rows. |
| 437 | `event-ticket` | Ticket (QR) | NEW | Ticket with QR code. |
| 438 | `ticket-pay` | Pay for a ticket | FLAG | Ticket checkout sheet with local fee line. Switch `paid_tickets` off at launch. |
| 439 | `ticket-pay-failed` | Pay for a ticket · payment failed | FLAG | Ticket payment failed. Switch `paid_tickets` off at launch. |
| 440 | `ticket-refund` | Pay for a ticket · refund | FLAG | Ticket refund status. Switch `paid_tickets` off at launch. |
| 441 | `tickets-mine` | My tickets · list | FLAG | My tickets list. Switch `paid_tickets` off at launch. |
| 442 | `ticket-used` | My tickets · a used ticket | FLAG | Used ticket with check-in time. Switch `paid_tickets` off at launch. |
| 443 | `event-cancelled` | My tickets · event cancelled | FLAG | Cancelled event ticket with refund notice. Switch `paid_tickets` off at launch. |
| 444 | `event-owner` | Event owner · overview | NEW | Event owner overview. |
| 445 | `event-guests` | Event owner · guest list | NEW | Event guest list. |
| 446 | `event-scan` | Event owner · scan tickets at the door | NEW | Scan tickets at the door, dark camera state. |
| 447 | `event-edit` | Event owner · edit event | NEW | Edit event with keyboard and notify note. |
| 448 | `event-cancel-confirm` | Event owner · cancel the event | NEW | Cancel event confirm alert. |
| 449 | `event-create` | Create an event | NEW | Create an event form. |

## Open and blocked

- Wiring the 54 states into the shipped app, real listings, moderation queue, seller checks, trip tables, event tables, ticket tokens and payments is still open.
- Marketplace, rides and paid ticket rows stay hidden at launch until `marketplace`, `rides` and `paid_tickets` are turned on with their required backend work.
- Cross-chapter links wait for the chapters that own the targets.
