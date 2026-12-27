# 15 · The 30 added controls (DOOR rows), drawn on their parent frames

Frame = 390x844 CSS px, origin = top-left of the screen. Every box is **x, y, w, h**. Hit areas are always at least 44x44. Pictures: `door-frames/<parent>.jpg` (the real frame with the control drawn on it; **pink dashed = add this**, **blue = already drawn, only wire it**, **orange = this moves**). The same data is in `scripts/handoff/frames/door-specs.json`.

## What changed from my first list

Looking at the real frames showed that my first register was wrong about several rows. Counts: **ADD (not drawn) 13, WIRE (drawn, only the tap is missing) 10, FIX (wrong parent or wrong control, corrected here) 7.**

| # | slug | class | parent frame | short |
|---|---|---|---|---|
| 1 | `feed-order` | ADD | `home-foryou` | Sort chip 'Top ⌄' at the right end of the tab strip (For You only) |
| 2 | `gist-menu-other` | WIRE | `pulse-feed` | The '...' on every anonymous card (also on pulse-detail header) |
| 3 | `gist-menu-own` | WIRE | `gists-mine` | The '...' on your own card |
| 4 | `anon-search` | ADD | `pulse-feed` | Search button in the Anonymous header |
| 5 | `edit-draw` | WIRE | `create-captured` | Edit toolbar icon [pencil] |
| 6 | `edit-music` | WIRE | `create-captured` | Edit toolbar icon [eighth-note] |
| 7 | `edit-crop` | WIRE | `create-captured` | Edit toolbar icon [crop] |
| 8 | `create-multi` | WIRE | `create-gallery` | 'Next' with 2 to 10 photos selected |
| 9 | `event-create-2` | FIX | `event-create` | The bottom button on event-create must say 'Next', not 'Publish event' (design fault D-022 |
| 10 | `quick-poll` | ADD | `create-poll` | Segmented control 'Poll / This or That' |
| 11 | `moment-mine-play` | WIRE | `home-foryou` | Your own ring (first in the Moments row) |
| 12 | `moments-history` | ADD | `moments-mine` | Archive button in the 'Viewed by' sheet header; and an 'Archive' ring-tile on profile-mome |
| 13 | `clip-menu` | ADD | `clips-viewer` | '...' button on the Clip |
| 14 | `sound-page` | WIRE | `clips-viewer` | 'Original sound · name' line under the caption |
| 15 | `clips-how` | FIX | `clips-intro` | Whole 'Clip vs Moment vs Post?' callout becomes the door, with a closing link 'Read the fu |
| 16 | `reps-lecturers` | ADD | `explore-people` | Two cards 'Class reps' and 'Lecturers' above the grid (For you tab) |
| 17 | `invites-mine` | ADD | `explore-invite` | 'My invites' row under the Campus Connector progress bar |
| 18 | `contest-entry` | FIX | `clash-hub` | The 'Photo contest' card is already drawn in 'This week's challenges' (earlier register sa |
| 19 | `friends-drop` | ADD | `drop-result` | Segmented control 'Campus / Friends' under the result card |
| 20 | `streak-milestones` | ADD | `streak-detail` | 'Milestones' row under the Streak-shield card |
| 21 | `points-page` | ADD | `profile-me and streak-detail` | 'Points' chip on profile-me; 'Points' row on streak-detail |
| 22 | `chats-archived` | ADD | `chats-list` | 'Archived' row at the top of the list (only when n > 0) |
| 23 | `emoji-keyboard` | WIRE | `chat-thread` | Smiley in the message field |
| 24 | `class-chat-extras` | WIRE | `chat-course` | Three drawn controls: header info, 'Seen by 62', pinned banner |
| 25 | `class-page-menu` | FIX | `class-detail` | The '...' is already drawn in the header (earlier register said ADD). Menu rows per the de |
| 26 | `pq-answers` | ADD | `pq-detail` | 'All answers' row after the two Top answers |
| 27 | `offline-files` | FIX | `library-mine and settings-data` | Earlier register said 'My files row on library-mine'; library-mine IS the My files screen. |
| 28 | `edit-profile-more` | ADD | `profile-edit` | Four rows continuing the list under 'Profile theme': Courses, Study place, Links, Cover |
| 29 | `saved-collections` | FIX | `profile-saved` | The collections are already drawn as the 2x2 grid (earlier register said ADD a row); the + |
| 30 | `admin-audit-detail` | FIX | `admin-audit` | `admin-audit` is the frame that draws the audit list (4 rows). Earlier register guessed ad |

---
### 1. `feed-order` · ADD · parent `home-foryou`
**Control.** Sort chip 'Top ⌄' at the right end of the tab strip (For You only)

**Icon and size.** chevron-down 14 px, after the word 'Top'

**Place (390x844).** Pill x=296 y=103 w=72 h=30 (right margin 22, same as the cards). Hit box 72x44, y=96.

**Style.** Fill = --fill, text 13/600 --label, radius full. Label shows the current choice: Top or Newest.

**Tap.** Opens `feed-order` (sheet). Default Top, remembered per device.

**Notes.** The three tabs stop being evenly spaced: left-align them, 24 px gap: For You x=22, Connections x=101, Campus x=214 (labels stay 15/600, active underline follows the label). Chip shows on For You only; on Connections and Campus the strip is left-aligned and no chip is drawn.

![home-foryou](door-frames/home-foryou.jpg)

**Boxes.** `home-foryou` add x=296 y=103 w=72 h=30; `home-foryou` shift x=22 y=104 w=252 h=30

---
### 2. `gist-menu-other` · WIRE · parent `pulse-feed`
**Control.** The '...' on every anonymous card (also on pulse-detail header)

**Icon and size.** ellipsis (already drawn, 24 px)

**Place (390x844).** Drawn at the card's top-right: x=340 y=238. Hit box 44x44 centred on the icon (first card: x=328 y=227).

**Style.** Already drawn; do not restyle.

**Tap.** Opens `gist-menu-other` (sheet). Report -> report-reasons. 'Reply privately' -> anon-chat-start only when switch anonymous_chat is on, otherwise hide that row.

**Notes.** pulse-detail draws the same '...' in its header (x=350 y=66).

![pulse-feed](door-frames/pulse-feed.jpg)  ![pulse-detail](door-frames/pulse-detail.jpg)

**Boxes.** `pulse-feed` wire x=328 y=227 w=44 h=44; `pulse-feed` wire x=328 y=515 w=44 h=44; `pulse-detail` wire x=340 y=56 w=44 h=44

---
### 3. `gist-menu-own` · WIRE · parent `gists-mine`
**Control.** The '...' on your own card

**Icon and size.** ellipsis (already drawn)

**Place (390x844).** Drawn at x=340 y=177 on each card. Hit box 44x44.

**Style.** Already drawn.

**Tap.** Opens `gist-menu-own` (sheet): one row, Delete (red) -> gist-delete-confirm.

**Notes.** Same rule on your own card in pulse-feed and pulse-detail (the card is yours when author id = you).

![gists-mine](door-frames/gists-mine.jpg)

**Boxes.** `gists-mine` wire x=328 y=165 w=44 h=44; `gists-mine` wire x=328 y=440 w=44 h=44

---
### 4. `anon-search` · ADD · parent `pulse-feed`
**Control.** Search button in the Anonymous header

**Icon and size.** search 19 px (same weight as trending-up)

**Place (390x844).** 38x38 circle x=240 y=78, 8 px left of the trending button (trending is x=286..324). Hit box 44x44 (x=237 y=75).

**Style.** Identical to the trending and info buttons: 38 circle, --fill, icon --label.

**Tap.** Opens `anon-search` (full screen). Results use the dark cards and never show a name.

**Notes.** Order of the three buttons, left to right: search, trending, info.

![pulse-feed](door-frames/pulse-feed.jpg)

**Boxes.** `pulse-feed` add x=240 y=78 w=38 h=38

---
### 5. `edit-draw` · WIRE · parent `create-captured`
**Control.** Edit toolbar icon [pencil]

**Icon and size.** pencil 22 px (already drawn, inside a 44 px circle)

**Place (390x844).** Icon at x=341 y=253; circle and hit box x=330 y=242 w=44 h=44.

**Style.** Already drawn.

**Tap.** Opens `edit-draw`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen.

**Notes.** Toolbar order top to bottom: download (toast 'Saved to your phone'), type, smile, pencil, eighth-note, crop.

![create-captured](door-frames/create-captured.jpg)

**Boxes.** `create-captured` wire x=330 y=242 w=44 h=44

---
### 6. `edit-music` · WIRE · parent `create-captured`
**Control.** Edit toolbar icon [eighth-note]

**Icon and size.** eighth-note 22 px (already drawn, inside a 44 px circle)

**Place (390x844).** Icon at x=341 y=309; circle and hit box x=330 y=298 w=44 h=44.

**Style.** Already drawn.

**Tap.** Opens `edit-music`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen.

**Notes.** Toolbar order top to bottom: download (toast 'Saved to your phone'), type, smile, pencil, eighth-note, crop.

![create-captured](door-frames/create-captured.jpg)

**Boxes.** `create-captured` wire x=330 y=298 w=44 h=44

---
### 7. `edit-crop` · WIRE · parent `create-captured`
**Control.** Edit toolbar icon [crop]

**Icon and size.** crop 22 px (already drawn, inside a 44 px circle)

**Place (390x844).** Icon at x=341 y=365; circle and hit box x=330 y=354 w=44 h=44.

**Style.** Already drawn.

**Tap.** Opens `edit-crop`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen.

**Notes.** Toolbar order top to bottom: download (toast 'Saved to your phone'), type, smile, pencil, eighth-note, crop.

![create-captured](door-frames/create-captured.jpg)

**Boxes.** `create-captured` wire x=330 y=354 w=44 h=44

---
### 8. `create-multi` · WIRE · parent `create-gallery`
**Control.** 'Next' with 2 to 10 photos selected

**Icon and size.** none (text button, already drawn)

**Place (390x844).** Next is x=336 y=65 w=37 h=25; hit box 72x44 at x=319 y=54. The numbered green badges (1,2,3...) are already drawn.

**Style.** Already drawn.

**Tap.** 2 to 10 selected -> `create-multi` (edit strip). Exactly 1 selected -> `create-captured`. 0 selected -> Next is greyed (--l3), not tappable. Eleventh tap shows toast 'You can pick up to 10'.

![create-gallery](door-frames/create-gallery.jpg)

**Boxes.** `create-gallery` wire x=319.8 y=54 w=72 h=44

---
### 9. `event-create-2` · FIX · parent `event-create` · was: Next on event-create
**Control.** The bottom button on event-create must say 'Next', not 'Publish event' (design fault D-022). event-create-2 already has its own Publish (top right), cover, date wheel, place row and audience row

**Icon and size.** none (text button, relabel)

**Place (390x844).** Relabel the drawn button at x=20 y=758 w=350 h=52 from 'Publish event' to 'Next'. Same button, same style.

**Style.** Unchanged style (--acc fill, 17/600 white, full radius).

**Tap.** Next -> `event-create-2` (cover, date and time wheel, place search, audience list). Publish (top right of event-create-2, x=312 y=62) -> `create-posted`.

**Notes.** Why: event-create-2 repeats When / Where / Who can see with real pickers and carries the Publish button; two Publish buttons on two steps cannot both be right. Step 1 = name + rough when/where/who; step 2 = cover, exact date/time, place search, audience, Publish.

![event-create](door-frames/event-create.jpg)

**Boxes.** `event-create` wire x=20 y=758 w=350 h=52

---
### 10. `quick-poll` · ADD · parent `create-poll`
**Control.** Segmented control 'Poll | This or That'

**Icon and size.** none

**Place (390x844).** x=20 y=102 w=350 h=36 (radius full), directly under the header. Everything below moves down 48 px (Question label goes from y=114 to y=162).

**Style.** Same segmented style as Hot/New/Near you on pulse-feed: --fill track, white selected pill, 13/600.

**Tap.** 'This or That' segment swaps the form for `quick-poll` in place (no push). Poll is selected by default.

**Notes.** Content ends at y=626 after the move, still inside the frame.

![create-poll](door-frames/create-poll.jpg)

**Boxes.** `create-poll` add x=20 y=102 w=350 h=36; `create-poll` shift x=16 y=106 w=358 h=470 (content below moves down 48 px)

---
### 11. `moment-mine-play` · WIRE · parent `home-foryou`
**Control.** Your own ring (first in the Moments row)

**Icon and size.** plus badge already drawn at the ring's bottom-right

**Place (390x844).** Ring+label: x=16 y=150 w=74 h=96 (ring 60 px). Hit box = ring + label.

**Style.** Already drawn.

**Tap.** Ring -> `moment-mine-play` (you watching your own Moment; the viewer stack at its bottom -> `moments-mine`). The small + badge -> create-menu. If you have no live Moment the ring -> create-menu.

**Notes.** Fix to the old wiring: it went straight to moments-mine.

![home-foryou](door-frames/home-foryou.jpg)

**Boxes.** `home-foryou` wire x=18 y=148 w=76 h=98

---
### 12. `moments-history` · ADD · parent `moments-mine`
**Control.** Archive button in the 'Viewed by' sheet header; and an 'Archive' ring-tile on profile-moments-tab

**Icon and size.** archive 16 px

**Place (390x844).** moments-mine: 32x32 circle x=24 y=388 (mirror of the close X, which is x=334..366). Hit box 44x44 x=18 y=382.  profile-moments-tab: 4th tile after the three rings, x=282 y=150, ring 72 px dashed --l3, archive 24 px inside, label 'Archive' 12/600 at y=226.

**Style.** moments-mine: same fill as the X button. profile-moments-tab: same size as the rings so the row stays one rhythm.

**Tap.** Both open `moments-history` (private archive; Select -> select mode U-008).

![moments-mine](door-frames/moments-mine.jpg)  ![profile-moments-tab](door-frames/profile-moments-tab.jpg)

**Boxes.** `moments-mine` add x=24 y=388 w=32 h=32; `profile-moments-tab` add x=282 y=150 w=74 h=74

---
### 13. `clip-menu` · ADD · parent `clips-viewer`
**Control.** '...' button on the Clip

**Icon and size.** ellipsis 22 px, white

**Place (390x844).** Top-right: 40x40 circle x=335 y=58 (right edge 375, centred over the action rail at x=355). Not in the rail: the rail already ends at y=728 and the tab bar starts at y=754.

**Style.** Fill rgba(0,0,0,.28), icon white. Hit box 44x44 x=333 y=56.

**Tap.** Opens `clip-menu` (sheet): Report -> report-reasons; Tip creator -> tip-sheet only when creator_tips is on; Copy link; Not interested.

**Notes.** Decision: top-right, because the rail has no free slot (see changes C-004).

![clips-viewer](door-frames/clips-viewer.jpg)

**Boxes.** `clips-viewer` add x=335 y=58 w=40 h=40

---
### 14. `sound-page` · WIRE · parent `clips-viewer`
**Control.** 'Original sound · name' line under the caption

**Icon and size.** music note (already drawn, 14 px)

**Place (390x844).** Line is x=16 y=708 w=270 h=19. Hit box x=8 y=694 w=290 h=44.

**Style.** Already drawn.

**Tap.** Opens `sound-page` (who made it, Clips using it, 'Use this sound').

![clips-viewer](door-frames/clips-viewer.jpg)

**Boxes.** `clips-viewer` wire x=8 y=694 w=290 h=44

---
### 15. `clips-how` · FIX · parent `clips-intro` · was: Read the full guide link at the foot
**Control.** Whole 'Clip vs Moment vs Post?' callout becomes the door, with a closing link 'Read the full guide ›'

**Icon and size.** info 16 px (already drawn at the callout's left)

**Place (390x844).** Callout x=28 y=643 w=334 h=78 is the hit box. Add one line at its end: 'Read the full guide ›' 13/600 --acc, x=70 y=709; the callout grows 20 px.

**Style.** No new component: the callout is already a --fill card.

**Tap.** Opens `clips-how`. Also: a row 'How do Clips work?' on content-types (x=34 y=620) and on settings-help (first row group).

**Notes.** The frame cuts off 'Make a Clip' at the bottom (design fault D-021): the sheet content must scroll inside the sheet; the home bar never covers a button. This is why the link is NOT placed below the buttons as first planned.

![clips-intro](door-frames/clips-intro.jpg)

**Boxes.** `clips-intro` wire x=28 y=643 w=334 h=78; `clips-intro` add x=70 y=709 w=150 h=18

---
### 16. `reps-lecturers` · ADD · parent `explore-people`
**Control.** Two cards 'Class reps' and 'Lecturers' above the grid (For you tab)

**Icon and size.** users-round 22 px (Class reps), presentation 22 px (Lecturers)

**Place (390x844).** Row y=148 h=64, two cards 175 wide: x=16 and x=199 (gap 8), radius 22. The grid below moves down 72 px.

**Style.** Card --fill, icon in a 36 px tile --acc 12%, label 15/600, sub-label 13 --l2 ('Your faculty').

**Tap.** Each opens `reps-lecturers` with its segment preselected (the segmented control there is Class reps | Lecturers | Creators; the Creators tab here keeps its own tab).

**Notes.** The cards show on the For you tab only.

![explore-people](door-frames/explore-people.jpg)

**Boxes.** `explore-people` add x=16 y=148 w=175 h=64; `explore-people` add x=199 y=148 w=175 h=64; `explore-people` shift x=16 y=152 w=358 h=480 (content below moves down 72 px)

---
### 17. `invites-mine` · ADD · parent `explore-invite`
**Control.** 'My invites' row under the Campus Connector progress bar

**Icon and size.** ticket 20 px in a 36 px tile

**Place (390x844).** x=28 y=590 w=334 h=56. Tile x=36, title 15/600 at x=82, sub 13/400 --l2, chevron-right 18 at x=336.

**Style.** --fill row, radius 18.

**Tap.** Opens `invites-mine`. Sub line: '3 codes left this week'; after all used: 'All used'.

![explore-invite](door-frames/explore-invite.jpg)

**Boxes.** `explore-invite` add x=28 y=590 w=334 h=56

---
### 18. `contest-entry` · FIX · parent `clash-hub` · was: ADD the 'Photo contest' card
**Control.** The 'Photo contest' card is already drawn in 'This week's challenges' (earlier register said ADD)

**Icon and size.** camera (already drawn, in a pink 44 tile)

**Place (390x844).** Card x=16 y=534 w=358 h=76.

**Style.** Already drawn.

**Tap.** Opens `contest-entry`. Dark: the whole screen is behind campus_clash.

![clash-hub](door-frames/clash-hub.jpg)

**Boxes.** `clash-hub` wire x=16 y=534 w=358 h=76

---
### 19. `friends-drop` · ADD · parent `drop-result`
**Control.** Segmented control 'Campus | Friends' under the result card

**Icon and size.** none

**Place (390x844).** x=20 y=418 w=350 h=36. Friends list rows begin y=470, 56 px each, up to the buttons (y=696).

**Style.** Same segmented style as elsewhere (--fill track, white selected pill).

**Tap.** 'Friends' swaps the lower area for `friends-drop` (ranked list of connections only). Campus is default and shows the empty area as drawn.

**Notes.** Behind switch daily_drop.

![drop-result](door-frames/drop-result.jpg)

**Boxes.** `drop-result` add x=20 y=418 w=350 h=36

---
### 20. `streak-milestones` · ADD · parent `streak-detail`
**Control.** 'Milestones' row under the Streak-shield card

**Icon and size.** trophy 20 px in a 40 px tile

**Place (390x844).** x=16 y=730 w=358 h=56 (below the shield card, which ends y=718). It sits under the tab bar in the 844 frame; the screen scrolls.

**Style.** --fill row, radius 22, tile like the shield tile (blue).

**Tap.** Opens `streak-milestones`.

**Notes.** Behind streaks_points. Second row 'Points' below it (door points-page) at y=798.

![streak-detail](door-frames/streak-detail.jpg)

**Boxes.** `streak-detail` add x=16 y=730 w=358 h=56

---
### 21. `points-page` · ADD · parent `profile-me and streak-detail`
**Control.** 'Points' chip on profile-me; 'Points' row on streak-detail

**Icon and size.** star 15 px in the chip; coins 20 px in the row

**Place (390x844).** profile-me: chip inserted after Badges, x=273 y=443 h=34 w=100 (Wrapped moves from x=273 to x=381, the row scrolls sideways). streak-detail: row x=16 y=798 w=358 h=56 under Milestones.

**Style.** Chip: same as Badges (icon 15 + label 14/600, --fill, full radius). Label 'Points'. Row: --fill, radius 22.

**Tap.** Both open `points-page`.

**Notes.** Behind streaks_points: the chip and the row are not rendered when dark.

![profile-me](door-frames/profile-me.jpg)  ![streak-detail](door-frames/streak-detail.jpg)

**Boxes.** `profile-me` add x=273 y=443 w=100 h=34; `profile-me` shift x=381 y=443 w=130 h=34 (content below moves down 108 px); `streak-detail` add x=16 y=798 w=358 h=56

---
### 22. `chats-archived` · ADD · parent `chats-list`
**Control.** 'Archived' row at the top of the list (only when n > 0)

**Icon and size.** archive 20 px

**Place (390x844).** x=16 y=204 w=358 h=52, directly under the chip row (chips end y=194). The first chat row moves from y=206 to y=260.

**Style.** Text 'Archived' 15/600, count in --l2 at right, chevron-right 18. No fill, hairline below.

**Tap.** Opens `chats-archived`. Row is hidden when no chat is archived. The 'Requests 2' chip in the strip is a different list; keep it.

![chats-list](door-frames/chats-list.jpg)

**Boxes.** `chats-list` add x=16 y=204 w=358 h=52; `chats-list` shift x=16 y=208 w=358 h=420 (content below moves down 54 px)

---
### 23. `emoji-keyboard` · WIRE · parent `chat-thread`
**Control.** Smiley in the message field

**Icon and size.** face-slightly-smiling 22 px (already drawn)

**Place (390x844).** Icon x=289 y=781. Hit box 44x44 x=278 y=770.

**Style.** Already drawn.

**Tap.** Opens `emoji-keyboard` (replaces the system keyboard; tabs Emoji | GIF (later) | Stickers, Recents first).

**Notes.** The same smiley on chat-course.

![chat-thread](door-frames/chat-thread.jpg)

**Boxes.** `chat-thread` wire x=278 y=770 w=44 h=44

---
### 24. `class-chat-extras` · WIRE · parent `chat-course`
**Control.** Three drawn controls: header info, 'Seen by 62', pinned banner

**Icon and size.** info 22 px; eye 12 px; pin 14 px (all already drawn)

**Place (390x844).** Info: hit x=341 y=55 w=44 h=44. 'Seen by 62': x=48 y=245 w=290 h=44. Pinned banner: x=12 y=110 w=366 h=58.

**Style.** Already drawn.

**Tap.** info -> `class-chat-extras` (course info); 'Seen by 62' -> list sheet; banner -> scroll to the message, long-press on banner (rep only) -> Unpin.

**Notes.** One screen, three doors.

![chat-course](door-frames/chat-course.jpg)

**Boxes.** `chat-course` wire x=341 y=55 w=44 h=44; `chat-course` wire x=48 y=245 w=290 h=44; `chat-course` wire x=12 y=110 w=366 h=58

---
### 25. `class-page-menu` · FIX · parent `class-detail` · was: ADD a ... with files, mute, leave class
**Control.** The '...' is already drawn in the header (earlier register said ADD). Menu rows per the design: Add to calendar, Mute this class, Share, Report a problem with the course info

**Icon and size.** ellipsis 24 px (already drawn, green)

**Place (390x844).** Icon x=350 y=66; hit box 44x44 x=340 y=56.

**Style.** Already drawn.

**Tap.** Opens `class-page-menu` (sheet). 'Leave class' is not designed: do not build it; membership comes from the course list.

![class-detail](door-frames/class-detail.jpg)

**Boxes.** `class-detail` wire x=340 y=56 w=44 h=44

---
### 26. `pq-answers` · ADD · parent `pq-detail`
**Control.** 'All answers' row after the two Top answers

**Icon and size.** messages-square 20 px

**Place (390x844).** x=16 y=474 w=358 h=52 (the last answer card ends y=458). Title 'All answers' 15/600, count '7' in --l2, chevron-right 18.

**Style.** --fill row, radius 18.

**Tap.** Opens `pq-answers`.

**Notes.** Count is real; hide the row when there are 2 or fewer answers (all already shown).

![pq-detail](door-frames/pq-detail.jpg)

**Boxes.** `pq-detail` add x=16 y=474 w=358 h=52

---
### 27. `offline-files` · FIX · parent `library-mine and settings-data` · was: My files row on library-mine
**Control.** Earlier register said 'My files row on library-mine'; library-mine IS the My files screen. Doors: a 'Manage' link on the 'Downloaded for offline' header, and a 'Downloads' row on settings-data

**Icon and size.** chevron-right 18 px (row)

**Place (390x844).** library-mine: 'Manage ›' 13/600 --acc, right-aligned to x=374 on the header line y=394, hit box x=300 y=382 w=74 h=44.  settings-data: row x=16 y=456 w=358 h=52 under Download media (rows are 52 apart), title 'Downloads', value '24 MB', chevron-right x=344.

**Style.** Same as the other settings-data rows.

**Tap.** Both open `offline-files` (space used bar, swipe a file to remove from the phone).

![library-mine](door-frames/library-mine.jpg)  ![settings-data](door-frames/settings-data.jpg)

**Boxes.** `library-mine` add x=300 y=390.5 w=74 h=24; `settings-data` add x=16 y=456 w=358 h=52

---
### 28. `edit-profile-more` · ADD · parent `profile-edit`
**Control.** Four rows continuing the list under 'Profile theme': Courses, Study place, Links, Cover

**Icon and size.** book-open, map-pin, link, image, each 18 px white in a 30 px tile

**Place (390x844).** Rows are 52 px apart, same as the drawn rows: y=637, 689, 741, 793 (x=16 w=358). Tile 30x30 radius 8 at x=32; title 17/400 at x=74; value right-aligned ending x=332; chevron-right 18 at x=344. The last row is under the home bar: the form scrolls.

**Style.** Tile colours: --blue, --orange, --teal, --pink (tokens). Values: Courses '5', Study place 'Library', Links '2', Cover 'Default'.

**Tap.** Each opens a small editor (no frame exists; spec in U-021 of 07-not-designed). Done saves all, Cancel discards.

![profile-edit](door-frames/profile-edit.jpg)

**Boxes.** `profile-edit` add x=16 y=637 w=358 h=52; `profile-edit` add x=16 y=689 w=358 h=52; `profile-edit` add x=16 y=741 w=358 h=52; `profile-edit` add x=16 y=793 w=358 h=52

---
### 29. `saved-collections` · FIX · parent `profile-saved` · was: ADD a Collections row
**Control.** The collections are already drawn as the 2x2 grid (earlier register said ADD a row); the + is drawn

**Icon and size.** plus 24 px (already drawn)

**Place (390x844).** Cards: x=16 y=102 w=173 h=225 / x=201 y=102 / x=16 y=337 / x=201 y=337. Plus hit box x=340 y=56 w=44 h=44.

**Style.** Already drawn.

**Tap.** Card -> `saved-collections` (open one). Plus -> 'New collection' sheet (name field + Create). Long-press a card: Rename / Delete. 'All posts' cannot be deleted.

![profile-saved](door-frames/profile-saved.jpg)

**Boxes.** `profile-saved` wire x=16 y=102 w=173 h=225; `profile-saved` wire x=201 y=102 w=173 h=225; `profile-saved` wire x=16 y=337 w=173 h=225; `profile-saved` wire x=201 y=337 w=173 h=225; `profile-saved` wire x=340 y=56 w=44 h=44

---
### 30. `admin-audit-detail` · FIX · parent `admin-audit` · was: Parent admin-security
**Control.** `admin-audit` is the frame that draws the audit list (4 rows). Earlier register guessed admin-security

**Icon and size.** chevron-right 16 px --l3, ADD at the right of each row

**Place (390x844).** Rows are 67 px tall from y=100: row 1 y=100..167, 2 y=167..234, 3 y=234..301, 4 y=301..368 (x=16 w=358). Chevron x=356, vertically centred on the second text line (y=138+67n).

**Style.** Rows are drawn without a chevron; add one so they read as tappable.

**Tap.** A row opens `admin-audit-detail`. admin-audit itself opens from admin-dashboard ('Audit log') and from the admin tool list.

![admin-audit](door-frames/admin-audit.jpg)

**Boxes.** `admin-audit` wire x=16 y=100 w=358 h=67; `admin-audit` wire x=16 y=167 w=358 h=67; `admin-audit` wire x=16 y=234 w=358 h=67; `admin-audit` wire x=16 y=301 w=358 h=67; `admin-audit` add x=356 y=138 w=16 h=16; `admin-audit` add x=356 y=205 w=16 h=16; `admin-audit` add x=356 y=272 w=16 h=16; `admin-audit` add x=356 y=339 w=16 h=16
