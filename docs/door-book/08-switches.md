# 08 · Switches

22 switches, all in one registry, readable by server and app. On at launch: moments, confessions, class_checkin, events. A dark feature has no tab, tile, deep link, push type or accepted write.

| Switch | Name | Launch | Screens (PDF said) | Screens now (with the 18 confirmed) |
|---|---|---|---|---|
| `moments` | Moments | on | 12 | 0 |
| `confessions` | Anonymous posts | on | 22 | 0 |
| `class_checkin` | Class check-in | on | 16 | 0 |
| `events` | Events (free) | on | 12 | 12 |
| `marketplace` | Market | dark | 19 | 20 |
| `rides` | Ride share | dark | 13 | 18 |
| `voice_calls` | Voice calls | dark | 3 | 3 |
| `anonymous_comments` | Anonymous comments | dark | 2 | 2 |
| `anonymous_chat` | Anonymous chat | dark | 2 | 2 |
| `sponsored_posts` | Sponsored posts | dark | 3 | 3 |
| `partner_portal` | Partner portal | dark | 5 | 11 |
| `gsu_plus` | GSU Connect Plus | dark | 6 | 6 |
| `paid_tickets` | Paid event tickets | dark | 6 | 6 |
| `live_rooms` | Live rooms | dark | 7 | 8 |
| `wrapped` | GSU Wrapped | dark | 2 | 6 |
| `campus_clash` | Campus Clash | dark | 6 | 6 |
| `daily_drop` | Daily Drop | dark | 6 | 6 |
| `streaks_points` | Streaks, points and badges | dark | 7 | 7 |
| `stickers` | Sticker packs | dark | 2 | 2 |
| `spotlight` | Student of the week | dark | 2 | 2 |
| `creator_tips` | Tips for creators | dark | 3 | 3 |
| `security_captcha_enabled` | Quick check on sign-in | dark | 1 | 1 |

`partner_portal` names 5 screens in the PDF, 4 are FLAG rows; the partner home also belongs to `sponsored_posts`. `security_captcha_enabled` = human-check (D-014).

## Always-on screens that link into a dark screen (28): each link needs the guard

| From | Control | To | Switch |
|---|---|---|---|
| P#069 `home-foryou` | [Ellipsis] | P#625 `sponsor-why` | `sponsored_posts` |
| P#089 `post-cards` | [ShoppingBag] iPhone XR 64GB · ₦185,000… | P#401 `market-listing` | `marketplace` |
| P#089 `post-cards` | View | P#401 `market-listing` | `marketplace` |
| P#104 `home-dept` | [Trophy] Clash rank #1 | P#250 `clash-leaderboard` | `campus_clash` |
| P#133 `gist-menu-other` | [MessageCircleMore] Reply privately Ano… | P#331 `anon-chat-start` | `anonymous_chat` |
| P#156 `edit-stickers` | [Sticker] Sticker packs [ChevronRight] | P#158 `sticker-packs` | `stickers` |
| P#208 `clip-menu` | [HandCoins] Tip creator [ChevronRight] | P#210 `tip-sheet` | `creator_tips` |
| P#220 `explore-home` | [ShoppingBag] Market | P#396 `market-home` | `marketplace` |
| P#220 `explore-home` | [Car] Ride share | P#416 `rides-home` | `rides` |
| P#220 `explore-home` | [Star] Spotlight | P#255 `spotlight` | `spotlight` |
| P#220 `explore-home` | [Radio] Live | P#265 `live-list` | `live_rooms` |
| P#220 `explore-home` | [Swords] Campus Clash · Week 3 2d left … | P#237 `clash-hub` | `campus_clash` |
| P#230 `explore-states` | [Trophy] Clash | P#237 `clash-hub` | `campus_clash` |
| P#230 `explore-states` | [Gift] Daily Drop | P#252 `drop-intro` | `daily_drop` |
| P#272 `chats-list` | [Phone] | P#337 `call-list` | `voice_calls` |
| P#372 `deals-list` | [Store] Own a business near GSU? Reach … | P#627 `sponsor-onboard` | `partner_portal` |
| P#434 `events-home` | [Ticket] | P#441 `tickets-mine` | `paid_tickets` |
| P#448 `event-cancel-confirm` | Cancel event | P#441 `tickets-mine` | `paid_tickets` |
| P#450 `profile-me` |  | P#256 `streak-detail` | `streaks_points` |
| P#450 `profile-me` | [Sparkles] Wrapped | P#258 `wrapped-1` | `wrapped` |
| P#462 `profile-other` |  | P#256 `streak-detail` | `streaks_points` |
| P#466 `profile-themes` | Plus | P#473 `plus-manage` | `gsu_plus` |
| P#466 `profile-themes` | Try GSU Connect Plus | P#469 `plus-sheet` | `gsu_plus` |
| P#481 `card-styles` | Unlock with Plus | P#469 `plus-sheet` | `gsu_plus` |
| P#488 `notif-rows-more` | [Car] Sani wants to join your trip Gomb… | P#424 `rides-inbox` | `rides` |
| P#492 `lockscreen` | Don’t lose your 14-day flame 🔥 8:00 PM … | P#256 `streak-detail` | `streaks_points` |
| P#569 `admin-dashboard` | [Store] 4 Partners & ads | P#590 `admin-partners` | `partner_portal` |
| P#594 `studio-compose` | Preview | P#237 `clash-hub` | `campus_clash` |

## The 18 screens that had no switch: confirmed and written in (round 2)

The PDF marked 93 rows FLAG. These 18 belong to a dark feature but were not marked. Each was opened and read; the `switch` field is now set on all 18 (`door-book.json`, `screen-registry.csv`). **7 of the 18 differ from the earlier suggestion**: the seven partner-side screens (business sign-up to redeem) are the partner portal, not the student-facing sponsored card.

| Screen | Switch written | Earlier suggestion | Why |
|---|---|---|---|
| P#259 `wrapped-2` | `wrapped` | `wrapped` | Card 2 to 5 of the same five-card story as wrapped-1. |
| P#260 `wrapped-3` | `wrapped` | `wrapped` | Card 2 to 5 of the same five-card story as wrapped-1. |
| P#261 `wrapped-4` | `wrapped` | `wrapped` | Card 2 to 5 of the same five-card story as wrapped-1. |
| P#262 `wrapped-5` | `wrapped` | `wrapped` | Card 2 to 5 of the same five-card story as wrapped-1. |
| P#264 `live-room` | `live_rooms` | `live_rooms` | The room itself; live-list, live-host and the rest are already live_rooms. |
| P#401 `market-listing` | `marketplace` | `marketplace` | Listing detail opens from market-home. |
| P#422 `rides-offer` | `rides` | `rides` | Offer, publish, request, wait and leave are the two sides of one trip; rides-where and rides-split are already rides. |
| P#423 `rides-published` | `rides` | `rides` | Offer, publish, request, wait and leave are the two sides of one trip; rides-where and rides-split are already rides. |
| P#425 `rides-request` | `rides` | `rides` | Offer, publish, request, wait and leave are the two sides of one trip; rides-where and rides-split are already rides. |
| P#426 `rides-requested` | `rides` | `rides` | Offer, publish, request, wait and leave are the two sides of one trip; rides-where and rides-split are already rides. |
| P#431 `rides-leave` | `rides` | `rides` | Offer, publish, request, wait and leave are the two sides of one trip; rides-where and rides-split are already rides. |
| P#627 `sponsor-onboard` | `partner_portal` | `sponsored_posts` | Business side: apply, wait, build a deal, preview, pay, results, redeem by scanning. Same account as business-billing and sponsor-pay. Students never see these; the student-facing card is sponsored_posts. **Changed.** |
| P#628 `sponsor-submitted` | `partner_portal` | `sponsored_posts` | Business side: apply, wait, build a deal, preview, pay, results, redeem by scanning. Same account as business-billing and sponsor-pay. Students never see these; the student-facing card is sponsored_posts. **Changed.** |
| P#631 `sponsor-create` | `partner_portal` | `sponsored_posts` | Business side: apply, wait, build a deal, preview, pay, results, redeem by scanning. Same account as business-billing and sponsor-pay. Students never see these; the student-facing card is sponsored_posts. **Changed.** |
| P#632 `sponsor-preview` | `partner_portal` | `sponsored_posts` | Business side: apply, wait, build a deal, preview, pay, results, redeem by scanning. Same account as business-billing and sponsor-pay. Students never see these; the student-facing card is sponsored_posts. **Changed.** |
| P#634 `sponsor-paid` | `partner_portal` | `sponsored_posts` | Business side: apply, wait, build a deal, preview, pay, results, redeem by scanning. Same account as business-billing and sponsor-pay. Students never see these; the student-facing card is sponsored_posts. **Changed.** |
| P#635 `sponsor-results` | `partner_portal` | `sponsored_posts` | Business side: apply, wait, build a deal, preview, pay, results, redeem by scanning. Same account as business-billing and sponsor-pay. Students never see these; the student-facing card is sponsored_posts. **Changed.** |
| P#636 `sponsor-redeem` | `partner_portal` | `sponsored_posts` | Business side: apply, wait, build a deal, preview, pay, results, redeem by scanning. Same account as business-billing and sponsor-pay. Students never see these; the student-facing card is sponsored_posts. **Changed.** |

**Dependency.** `partner_portal` needs `sponsored_posts` to be useful: a deal reviewed in the portal is only shown to students when `sponsored_posts` is on. Both are dark at launch. Turning `sponsored_posts` on with `partner_portal` off is allowed (nothing to show); the reverse is refused by the admin switch screen with the message 'Turn on Sponsored posts first'.


## Events now have a switch
`events` (Events (free)) is **ON at launch**. It guards these 12 screens: `event-create-2`, `events-home`, `event-detail`, `event-going`, `event-ticket`, `event-cancelled`, `event-owner`, `event-guests`, `event-scan`, `event-edit`, `event-cancel-confirm`, `event-create`. `paid_tickets` stays dark and **requires** `events` (if events is off, tickets are off too). When `events` is off: no Events tile on Campus/Explore, event cards disappear from feeds, deep links go to `feature-off`, the server refuses event writes. Details: `12-decisions.md` D7.

