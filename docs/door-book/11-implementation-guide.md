# 11 · Implementation guide

## A. Build order
Each step depends on the one above it. Dark features are built in full, behind their switch, in the same pass as their chapter.

1. **Foundations**: tokens (09-tokens), the font stack, the switch registry (22 switches, one place, readable by server and app), the screen registry (below), toast and sheet components, tab bar.
2. **Launch, sign in, sign up, setup** (chapters 01, 02, 03): splash routing first, because every other route depends on it.
3. **Home and posts** (04, 05): For You, Connections, Campus stream, post detail, comments, reactions, menus.
4. **Create** (07), then **Moments, notices, Clips** (08).
5. **Explore and search** (09), then **Anonymous** (06; lives under Explore).
6. **Chats** (11), then **Campus hub** (12) and **Check-in** (13).
7. **Profile, notifications, settings** (15, 16, 17).
8. **System states** (18): global triggers and component sheets, last because they touch every screen.
9. **Staff, admin, management** (19, 20).
10. **Dark features** (10 fun, 14 market/rides/events, 21 partners): build behind switches, test that they are invisible.
11. **Android adaptations** (22).

## B. The screen registry (do this first)
One file, one row per slug. Nothing else decides what exists.

```
{ id: "state-camera-denied", kind: "trigger" | "route" | "sheet" | "state" | "variant" | "gesture" | "reference",
  parent: "create-camera" | null, switch: "campus_clash" | null, doorKind: "TRIGGER", ... }
```
* `kind` comes from the Doors register: TAP/TAB/DOOR/INTENDED → route or sheet; STATE → state of `parent`; VARIANT → component variant; GESTURE → gesture handler on `parent`; TRIGGER → opened by a handler (push, deep link, server code, role, age); REFERENCE/OUTSIDE/PLATFORM → not a route.
* A screen is **sheet** when its state tag says Sheet or it is drawn over its parent. Everything else is **route**.
* A test walks the registry: every route/sheet has an inbound door or a trigger handler; every `parent` exists; every `switch` exists.

## C. How to code each door kind
| Kind | Code it as |
|---|---|
| TAP / DOOR / INTENDED | A real tap that navigates. DOOR rows mean the control does not exist in the drawing: add it exactly where the Doors register says. |
| STATE | A component state of the parent (a prop or a store value). No route, no history entry. |
| VARIANT | A `kind` prop on one component. |
| GESTURE | A gesture handler on the parent (pull, double-tap, long-press, swipe). Always give a non-gesture alternative where one exists in the drawing (the `...` button). |
| TRIGGER | A handler: session-ended interceptor, terms-version check on launch, push-type router, deep-link router, age gate, role gate. Write the trigger condition in the handler's comment. |
| FLAGOFF | Only reachable when its switch is ON; the `feature-off` screen is the fallback if the switch flips while the screen is open. |
| REFERENCE / PLATFORM / OUTSIDE | Not routes. Build the components; emails and website are separate deliverables. |

## D. Definition of done, per screen (copy into the tracker note)
1. Slug and P# written together in the note.
2. Way in works exactly as the Doors register says, including the added DOOR control if any.
3. Every control in "Controls and where they go" does that, and every "REQUIRED (not drawn)" control exists. Toasts use the design's words.
4. Every scenario in Splits is built (as state, variant or separate screen, as stated).
5. Layout within 2 px, tokens only, radii 22 cards / 40 sheets / pill buttons.
6. Type from the token table (scale + display sizes); no half-sizes.
7. Text contrast at least 4.5:1 in light and dark; error text uses `--red-text`.
8. Proof at 390x844, 375 and 320, light and dark, set beside the design.
9. If the screen or any door into it is behind a switch: the dark test passes (see E).
10. Tracker status set to Built, then Verified after review.

## E. Switch guard pattern (four layers, one test each)
1. **Client**: the tab, tile, row or button is not rendered when the switch is dark.
2. **Router**: the route/deep link resolves to `feature-off` when dark.
3. **Push**: the push type is not sent and, if received, routes to `feature-off`.
4. **Server**: the write (insert/update/RPC) is refused even if the request is forged.
The Switches page lists every always-on screen that links into a dark screen: each is a layer-1 guard to build.

## F. Writing status notes
`P#091 reshare-sheet · Built · door: Share ... on post-detail · scenarios: 3/3 · tokens ok · contrast ok · proof 390/375/320 light+dark`
Never write a bare number; never write only the title.

## G. When two sources disagree
1. This book's corrections (D-xxx, A-xxx).
2. The design's token file (`index.css`) and the wiring table.
3. The drawing.
4. The PDF's prose.
5. The blueprint (superseded for tokens, tab names and radii; still authoritative for roles, verification levels, under-18 rules, switch policy).

## H. Decisions I made for you (each is reversible; change the line, not the plan)
*Decisions 1 to 9 are below. DEC-10 to DEC-20 (type snapping, the 18 switches, lecturer check-in, small screens, Android, the not-designed screens, U-021, launch switches, scenario classes, registry kinds, old-app grades) are in `12-decisions.md`, which lists all twenty.*

| # | Decision | Where | Reverse by |
|---|---|---|---|
| 1 | The app's cap mark is the brand mark everywhere (D-019) | splash, auth, share cards | swap one asset |
| 2 | Secondary text darkened to rgba(60,60,67,.75) (D-012) | `--l2` | change one token |
| 3 | 'Post Clip' lands on `clips-viewer`, not Home (D-009) | `clips-publish` | change one target |
| 4 | Free events ON at launch, paid tickets dark | Switches page | add an `events` switch |
| 5 | Welcome 2 card block 20 px shorter (D-010) | `onb-2` | restore 480 px |
| 6 | Your Moment ring opens your own Moment; the viewer stack opens viewers | `home-foryou`, `moment-mine-play` | point ring at `moments-mine` |
| 7 | No Anonymous tab; Anonymous under Explore (A-002) | shell | n/a (matches the design) |
| 8 | `chat-menu` retired in favour of `msg-menu-mine` / `msg-menu-other` (D-013) | chat-thread | keep both |
| 9 | `human-check` treated as FLAG (D-014) | sign-in | n/a |

## I. Questions that were open, and where each is closed
| Question | Answer | Where |
|---|---|---|
| `admin-audit-detail`: which frame draws the list it opens from | `admin-audit` (the audit log); fixed in round 2 | 02-doors.md |
| Are the 99 old-app matches right | Graded EXACT 59, CLOSE 19, SHARED 9, NONE 8, WEAK 4; 13 codes were changed | 13-old-app-matches.md |
| Does the lecturer's start check-in replace the student tile or sit beside it | **Replaces it**, in the same slot; the role decides | DEC-12, U-022, 01-shell-and-navigation.md |
| How do 375 and 320 differ from 390 | 375 shrinks; 320 re-flows (table per element) | DEC-13, U-023 |
| Is 390 the Android target | Yes; only chapter 22 is Android-specific | DEC-14, U-024 |
| Do the 11 not-designed screens get frames | No; the written layout in 07 is the final design | DEC-15 |
| Where are the four profile-edit editors specified | U-021 | 07-not-designed.md |

Still Nelson's call: the launch value of each switch (DEC-17).

## J. Files added in round 2
`12-decisions.md` · `13-old-app-matches.md` (+ `old-app-matches.csv/.json`, `old-app/*.webp`) · `14-screen-registry.md` (+ `screen-registry.csv/.json`; seed the registry in section B from the json) · `15-door-controls.md` (+ `door-frames/*.jpg`) · `16-scenario-check.md` (+ `frames/*.jpg`). Regenerate with `python3 scripts/handoff/build.py && python3 scripts/handoff/round2.py`; pictures with `scripts/handoff/round2_images.py`.
