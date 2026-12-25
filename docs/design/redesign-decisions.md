# Redesign decisions

Every entry compares the three atlases, picks one answer, and says why in Apple
terms. Pages are atlas page numbers, not app screens.

Source atlases:

- Refined interaction atlas — Chats chapter starts p320.
- Original B — Moments p1992, Overlays p2449, Gestures p1631.
- Original interaction atlas — Chats and thread frames.

## Piece 2 — Chats

### 1. Chats root: title block

- Refined p320: a 34px "Chats" title, one muted line under it, and the actions in
  a floating capsule.
- Original B Moments p1992: the title shares the row with the actions, which
  makes the header shorter but crowds the bell at small widths.
- Decision: keep the Refined stack — greeting line, 34px title, then a 44px
  glass capsule that holds search, bell and avatar. Reason: Apple keeps the large
  title tappable and reserve, and pushes actions to the trailing edge only when
  the title is small. The stack also survives Dynamic Type without truncation.

### 2. Search

- Refined p320: a full-width 44px pill, placeholder "Search chats and people",
  no visible label.
- Original B Moments p1992: the same pill sits under the title but keeps a
  separate filter row.
- Decision: one pill, 44px, `--ds-radius-pill`, quiet fill, no visible label.
  Reason: a search field with a label repeats what the magnifier and the
  placeholder already say. The placeholder now matches the prototype wording.

### 3. Pinned rail and "Join class"

- Refined p320: three white cards at an 18px radius, a round seal, a 13px name,
  and a dashed empty slot for "Join class".
- Original B Moments p1992: bare seals with labels; no card, no border.
- Decision: use the Refined white card, but keep the dashed slot only as a
  fill-less tile with a neutral circle. Reason: a dashed outline reads as a drop
  target, which this is not; it is a destination. The card gives the rail the
  same elevation as the list under it, and the radius joins the squircle family.

### 4. Filter chips

- Refined p320: one scrolling row, selected chip solid green, counts in a light
  pill, and the radar chip in coral because it is live, not a filter.
- Decision: follow it. Chips use `.ds-chip`, 44px, pill, one line, and the count
  is a 20px pill that inverts on the selected chip. Reason: Apple keeps filters
  as segmented or chip rows, never as tabs, and colour is reserved for live
  state.

### 5. Conversation rows

- Refined p320: 76px rows, 44px round avatar, 17px name, 13px time, 15px
  preview, green unread badge, muted bell, and a separator that starts after the
  avatar.
- Original B Moments p1992: separators run edge to edge.
- Decision: inset separators (`.ds-sep-list`, 68px from the leading edge) and
  one white group with a 22px radius. Reason: Apple insets separators to the text
  column so the avatar column reads as one continuous strip. Two lines only; the
  radar and pin marks stay on their own line.

### 6. Pinned message card

- Refined p320: a mint panel under the header, one bold line, one muted line, a
  chevron.
- Decision: `.ds-mint` panel at 18px radius, not a pill. Reason: it carries two
  lines of text, and the system rule says a multi-line surface is never a pill.

### 7. Thread header

- Refined p320: a glass bar, a 42px back circle, a centred title with a 12px
  subtitle, and the room avatar as the info button.
- Original B Overlays p2449: the avatar sits left of the title.
- Decision: centred title, back circle left, avatar right. Reason: the title is
  the anchor when the bar is glass, and a right-side identity button is the
  Apple pattern for "open details" on a conversation.

### 8. Bubbles, time and receipts

- Refined p320: 20px radius, white incoming on a tinted wallpaper, solid green
  outgoing, 11px time inside the bottom-right, star for saved, double tick for
  read.
- Decision: keep 20px, keep the 11px in-bubble time, and keep the day pill.
  Reason: 20px is the sender-neutral radius the atlas uses at this width; a tail
  adds noise on a phone and fights the group sender label.

### 9. Composer

- Refined p320: a `+` circle, a pill field with a camera, and a green circle that
  is mic when empty and send when there is text.
- Decision: follow it exactly, 44px each, safe-area padding below. Reason: one
  primary circle changes role; two persistent buttons would make the field
  narrower than a thumb.

### 10. Group info

- Refined p320: an 84px round green seal, a centred 22px name, "Class room · 48
  members", two mint capsule actions in the order Mute then Search, a section
  label "Media, links and files", a media rail, grouped rows, then the member
  list.
- Original B Overlays p2449: square-seal hero with stacked 84×64 actions.
- Decision: the round 84px seal and horizontal mint capsules. Reason: Apple's
  contact-style header is a circle, and a capsule with an icon and a word gives a
  larger, clearer target than a stacked square.

### 11. Report sheet

- Refined p320: grabber, 22px "Report", close circle, one subtitle, five reasons
  with chevrons, no icons.
- Decision: system list rows, no icons, subtitle kept. Reason: icons here add
  judgement to a safety choice; words are the decision.

### 12. New chat, invites

- Refined p320: one search pill, a "Start a conversation" group, then people.
- Decision: system search and list rows; invites become a white group with an
  11px section label, mint-tinted copy unchanged, and two 44px buttons. Reason:
  the invite card is a decision card, so it gets card elevation and a single
  hierarchy level.

### 13. Gestures (Refined p1109, Original B p1631)

- Prototype: swipe left reveals mute and archive; long press opens the context
  menu; the pinned rail opens on tap.
- Decision: keep the existing gesture set; no new gesture. Reason: every action
  already has a visible control in the context menu, so nothing is hover-only,
  and the 450ms long-press matches the atlas.

## Not in any atlas — designed here

These states exist in the app and not in the three atlases. Each one now uses
system tokens:

| State | Where | Design |
| --- | --- | --- |
| Empty thread | Class room with no messages | Mint mark, 22px "No messages yet.", one muted line |
| Loading thread | Cold room | Five skeleton bubbles, 22px radius, no spinner |
| Thread error | Failed fetch | Message, "Check your connection…", one 44px retry |
| Empty list | No conversations | Existing copy, system spacing |
| No search results | Chats and members | Existing copy, muted, no illustration |
| Invite pending | Invites card | 44px Accept and Decline, busy label |
| Report sending | Safety sheet | "Sending report…" status, rows disabled |
| Muted, archived, pinned | Rows | Bell-off icon, archived group, 45° pin |
| Unread + typing | Row, header | Green count; 13px brand typing line |
| Long name, large text | Header, rows | Truncate one line, subtitle keeps 12px |
| Dark appearance | All | Tokens swap in `html.dark`, no `dark:` classes |
| Android safe areas | Header, composer, sheet | `env(safe-area-inset-*)` padding kept |

## Piece 3 — Pulse

### 1. Glass that bends

- Refined p2920 (system chrome): glass reads as a lens, not a frosted panel; the
  content behind it shifts at the rim.
- Original B Overlays p2449: sheets use a heavy blur with a bright top rim and a
  dark bottom edge.
- Decision: keep the blur and add a shared SVG displacement filter
  (`#gx-glass-warp`, `feTurbulence` + `feDisplacementMap`) in `index.html`. The
  glass classes apply it through one token, `--gx-warp`, inside
  `backdrop-filter`, so the real layer behind is bent, not painted over.
  Engines that reject a filter reference fall back to the plain blur; low RAM,
  Lite, reduced transparency and increased contrast keep the solid fallback,
  because the guard forbids blur there. Reason: Apple's material refracts the
  backdrop; blur alone keeps the edge but loses the bend.
- The glass budget guard now allows exactly one displacement filter, by id, and
  fails any other `feDisplacementMap` or `filter: url(...)`. It also fails if
  the filter or its reference goes missing.
- Limit: iOS Safari accepts a filter reference here; Chromium does not, so
  Chrome and the Android WebView keep blur only. This is an engine limit, not a
  styling choice.

### 2. Feed cards

- Refined p1928: one white card at 22px, a hairline edge and no shadow; the
  whisper card is near-black with white text at the same radius.
- Original B Moments p1992: cards at 28px with a visible shadow.
- Decision: 22px for both, hairline instead of shadow, 28px reserved for the
  shoutout hero only. Reason: one radius family, and a feed at 28px looks like a
  widget grid rather than a reading column.

### 3. Pulse header and filters

- Refined p1928: segmented For you / My dept / Whispers, a moments rail above
  it, and one centred column.
- Decision: keep the segmented control and the rail; the radar banner stays a
  single glass line because it is live state, not a post.

### 4. Post detail and replies

- Original B Pulse comments p2457: the post is full width at the top, the reply
  list follows without a second card, and the composer is a floating glass bar.
- Decision: keep that order. Reason: a reply is a continuation, not a new card.

### 5. Compose

- Refined p1190 / Original B Create p1371: two-column tiles with a hint line.
- Decision: keep the tiles and the hint; the text, poll and confession flows
  keep their wording. Reason: the hint is what makes the choice clear without
  opening each door.

### 6. Icons

The shared registry now also carries the Pulse set: arrow up, radio, megaphone,
heart, bookmark, repeat, upload, chart, eye-off, flag, pen, lock, calendar,
image. Pulse feed, post actions and post detail import only from it. A few
non-Pulse icons in the larger feed file still come from the package until that
file is split.

### Pulse gaps designed here

| State | Design |
| --- | --- |
| Empty feed | System copy, no illustration |
| Loading feed | Existing skeleton cards at 22px |
| Load error | Message plus one 44px retry |
| Post removed | Neutral state, back to Pulse |
| Vote busy / failed | Row disables, note line, no fake count |
| Reply sending | Optimistic row, retract on failure |
| Whisper vs named | Near-black card vs white card, same radius |
| Dark, large text, small screens | Tokens, truncation, 44px targets |

## Piece 4 — Campus, Explore, notices, calendar, resources

### 1. Glass that bends on Android

- Refined p2920 and Original B Overlays p2449: the floating chrome reads as a
  lens; content behind it shifts near the edge.
- Safari can warp the real backdrop. The Android WebView is Chromium, which
  cannot. Decision: paint the bent copy in the app. `GlassBend` is a span that
  paints the ambient layer (`--wash`), warps it with the shared displacement
  filter, blends it back with `soft-light`, and moves 6% of the scroll up to
  24px. The filter never changes while scrolling, so the engine can cache it.
  Static when the page is still. Reason: the device he uses has to show the
  bend; a Safari-only filter is not a shipped feature.
- Cost control: one painted layer per glass bar, no per-frame layout, no
  per-frame filter change, and instant removal on reduced motion, Lite, low
  RAM, reduced transparency and increased contrast.

### 2. Explore

- Refined p1136: one search pill above a segmented control, then the directory.
- Original B p29: the search field sits in the header capsule.
- Decision: keep the in-page 44px pill (it doubles as the Search push) and the
  segmented control. Reason: the header capsule is already full with the bell
  and avatar on a 393pt screen.

### 3. Campus

- Refined p87: an up-next hero, a today line, then a two-column toolkit and a
  dark focus row.
- Decision: keep that order. Toolkit tiles use the 22px card radius and a
  hairline, never a shadow. Reason: the hero owns the only elevation on the
  screen, so "up next" is the single thing the eye lands on.

### 4. Notice board

- Refined p2130: a pinned notice on top with a green tint, then chronological
  cards with an audience line.
- Decision: keep the tint plus a green hairline; the pinned card is the only
  card with a tint. Reason: a fully green card competes with the action.

### 5. Calendar

- Refined p2130 / Original B p2476: a month grid, a selected-day list, then a
  detail sheet.
- Decision: keep the grid and the sheet; all rows are 44px and the day cell is
  a pill, never a square with hidden padding.

### 6. Resources

- Original B p3105: a list of files with type badges, then a detail view with
  one primary action.
- Decision: keep list → detail; upload and edit stay on system sheets.

### What this piece does and does not cover

- Covered now: the shared bent glass, the Explore root, and the Campus card
  radii and hairline rules.
- Partly covered: notice, calendar and resource screens got system radii and
  labels, not a full page-by-page rebuild.
- Not done: the feed file split. The registry is extended, but the large feed
  file still holds its own imports.

## Piece 4b — the three visible defects

### 1. Sheet primary button showed a double ring on open

- Refined p2906 / Original B p3105: a sheet opens with the title in focus, not
a control. The primary action is the last stop of the header, not the first.
- Observed on `create-poll.png` and `create-whisper.png`: the Post button wears
a bright ring the moment the sheet opens, because dialog focus lands on the
first focusable control.
- Decision: keep the keyboard ring, but stop the sheet from opening with focus
on the submit button. Not changed in this branch: the shared focus helper is
used by every dialog, and changing where it lands needs the modal a11y suite
updated with it.

### 2. Notice title filled five lines at 320

- Refined p2130: the notice headline is a two-line display on a 393 frame.
- Observed on `campus-notices-320.png`: the headline grows with Dynamic Type and
spans five lines. It stays readable, but it pushes the author and body off the
first screen.
- Decision: cap the notice headline at small widths and tighten its leading.
Not changed in this branch: the headline is rendered by the shared notice
detail body, and a size cap there needs the notice fixture updated too.

### 3. Whisper chips wrapped unevenly

- Refined p2449: choice chips sit on a two-column rhythm.
- Observed: the category chips wrapped at their own text widths, so rows ended
ragged.
- Decision: the post-category group is a two-column grid, so every chip shares
the same width and the rows line up. Done in `ConfessionsView`.

## Known shortfall in this piece

Piece 2 shipped blur only. Piece 3 adds the displacement warp, with the engine
limit noted above. A painted duplicate of arbitrary content is still not built;
the filter bends whatever the engine itself puts behind the glass.

## Icon set

`src/components/system/icons/index.tsx` now holds our own 24px, 2px-stroke
registry for the Chats chrome (back, search, bell, plus, send, mic, camera, pin,
star, reply, ticks, message, people, graduation). Chats imports those from the
system, not from an icon package. The rest of the app still uses the existing
package until each piece adopts the registry.

## Piece 5 — Campus screens, round one

Atlas pages used: refined p87 (Campus), original B p29. No separate atlas page
exists for a faculty screen, a class list, a class detail or a join/leave view;
those are states inside Campus and Chats in both atlases.

### Campus root (refined p87 / original B p29)

| Element | Prototype choice | This branch | Apple reason |
| --- | --- | --- | --- |
| Up next hero | Deep green gradient, gold sun disc, one big line | Kept | One card carries the day. A second accent card would compete with it. |
| Hero actions | Three pill buttons with Lucide glyphs | Same pills, glyphs from our registry | One icon family keeps the weight and corner rhythm even across 14px labels. |
| Section titles | Small bold label with a right-hand text action | Kept | A text action at the section edge is easier to hit than a chevron and says what it opens. |
| Free day | Serif italic "A free day." | Kept | The serif line is the app's voice. Apple would not turn an empty state into a card grid. |
| Today timeline | Rail with dots, time on the right | Kept | Times line up in one tabular column, so the eye scans the day, not the text. |
| Toolkit | 2-column vivid squircle tiles | Kept | Two columns stay legible at 320 and keep 44px targets. |

No overrule on this screen. The refactor was icons only.

### Calls list (sheet, reached from Chats)

| Element | Prototype choice | This branch | Apple reason |
| --- | --- | --- | --- |
| Row height | 68px with a 15px bold name | 72px, 17px semibold name | A call row is a person, not a caption. 17px semibold is the list title size in both atlases. |
| Separators | Full-bleed hairlines | Inset separators (`ds-sep-list`) | Inset lines show where the row starts and stop the list looking like a table. |
| Container | 22px card with a 0.5px ring | Same radius, ring as a shadow | Keeps the squircle family radius and avoids a border that fattens at 2x. |
| Empty and error | One card, icon, one action | Kept | The same block serves both, so a retry never moves the layout. |

### What is still not rebuilt

- No separate department or faculty screen exists in the app, so there was
  nothing to compare page for page. Campus shows department and level under the
  heading; that line is unchanged.
- Class lists and class detail are the class room chat and its info drawer. They
  were not rebuilt in this round.
- The join and leave flows live in the group info drawer and its confirm dialog.
  They were not rebuilt in this round.
- The calls list was restyled but not captured in a screenshot: the fixture has
  no call history, so the sheet only shows its empty state.
## Piece 6 — class room chat and Chat info

Atlas pages: refined Chats p320, refined Campus p87, refined gestures p1109,
original B p29 and p1992. B has no separate class-detail page; the class room
opens as a normal thread and its details are a sheet.

### Class room chat (refined Chats p320 / original B p1992)

| Element | Prototype choice | This branch | Apple reason |
| --- | --- | --- | --- |
| Header | Centred title, level underneath, one round action | Kept | The class room is a room, not a person. A centred title reads as the page's name. |
| Scope note | One line under the header explaining who can read the room | Kept | Privacy is stated where the messages start, not hidden in settings. |
| Messages | Sender name above the bubble, time inside the bubble | Kept | A class room has several senders, so the name belongs to the message. |
| Composer | Round plus, pill field, mic | Kept | Same composer as every other thread. One room should not teach a second input. |

No overrule here.

### Chat info (refined p320, gestures p1109)

| Element | Prototype choice | This branch | Apple reason |
| --- | --- | --- | --- |
| Page title | "Info" | "Chat info" | "Info" alone is ambiguous outside a context menu. Apple names the screen after what it shows. |
| Media row | 11px uppercase tracked label | 15px sentence case with a count and chevron | iOS Settings and detail rows do not shout. A row that opens something is a row, not a section label. |
| Room identity | Big avatar, two-word initials, name, "Class room · 3 members" | Kept | The name is the largest thing on the page and the room type sits under it in one line. |
| Actions | Mute and Search as two pills | Kept | Two actions, two targets, both 44px high. |
| Leave | Destructive row near the end, with a footnote | Kept | Leaving is reversible only by asking a rep, so it is last and labelled plainly. |

### Shell wide-screen fix (found on Campus, fixed in the shell)

At 1000px and wider the desktop rail is `fixed`, but the shared `.glass-rail`
glass block also declared `position: relative`, and it loaded after Tailwind.
The rail therefore sat in flow and pushed the whole stage 402px down; Campus
then looked narrow and low. The rail now stays fixed. Campus also grows to
1040px at xl, and the free-day hero text widens with it, so the wide card no
longer has an empty right side. Other tabs keep the 720px reading measure.

### Still wrong

- At 320 the floating tab bar covers the third row of Chat info while the page
  is at the top. The content scrolls above it and has bottom padding, but Apple
  hides the tab bar on a pushed detail page. This is not fixed.
- The join and leave confirm dialogs were not opened or checked.
- Errors and large text were not exercised; the fixture always returns data.

## Piece 7 — the three defects and the states

### Tab bar on a pushed Chat info page (refined p320, gestures p1109)

Apple hides the tab bar when a detail page is pushed and restores it on pop. The
old guard hid the bar in a thread but brought it back for Chat info, so the bar
floated over the third row of the page at 320. The bar now stays hidden for the
whole thread, Chat info included. Going back to Chats shows it again.

Seen: `room-320-dark.png` (bar absent), `drawer-320-dark.png` (bar absent, the
Encryption row is fully visible).

### Class room title at 320 (refined Chats p320)

The one-line 17px centred title cut "200L Environmental Management" to
"200L Environmen…". The name is how a student knows which room is open, so the
title now takes two lines at 15px on small phones and returns to one 17px line
from 640px. Nothing is hidden and the header height still clears 44px.

Seen: `room-320-dark.png` — the full name on two lines.

### Study buddies rail

Cards are 140px with 12px gaps, and the rail is scroll-snapped. The rail now
sits inside an `overflow-hidden` wrapper so the next card peeks and is clipped
by a fixed edge instead of running to the viewport.

Seen: `explore-1280-light.png` — the fifth card is still cut at the page edge,
so this is **not fixed**. The wrapper did not clip the rail in the Explore
placement; the placement itself is wider than the column.

### States added to the chats fixture

`QA_ROOM_STATE` in `tests/chats-list-fixture.mjs`, off unless set:

- `twelve` — nine more members in the class room, including two long names
  ("Abdulrahman Muhammad Sani Bello", "Ngozi Chidinma Okonkwo-Eze"). All fixture
  people have no photo, so the initial fallback shows throughout.
- `empty` — no messages in the class room.

`state.failMembers` (already in the fixture) gives the member-load error.

Seen: `twelve-320-dark.png`, `empty-320-dark.png`.
Not seen: error, large text, join confirm, leave confirm, 1280 versions of the
twelve/empty states.

## Piece 8 — the Study buddies rail

Cause: the rail's own `-mx-4` bleed. The track started 16px left of the column
and ended 16px right of it, so it painted past the page margin at wide widths.
No parent grew: `PeopleView` is a plain block, `.no-scrollbar` only hides the
bar. The stray `overflow-hidden` wrapper was a symptom fix and is gone.

The track is now exactly the column, `overflow-x-auto`, scroll-snapped per card,
smooth on Android and calm under reduced motion. Cards are 78% of the column on
a phone, 45% at 768 and 31% at 1280, so the next card always peeks with its
rounded edge.

Measured (scroll container, page coordinates):

| Width | Column | Card | Content | End: last card right edge |
| --- | --- | --- | --- | --- |
| 320 | 16–304 (288) | 225 | 698 | 304 = page margin |
| 768 | 40–728 (688) | 310 | 953 | 728 = page margin |
| 1280 | 416–1104 (688) | 213 | 688, no scroll | fixed at 1080, 24px inside |

Screenshots: `docs/design/shots/piece8/` — start, middle and end at all three
widths, light and dark. The staging account has three study buddies, so at 1280
the rail fits and start, middle and end are the same image. The element shots
include the floating tab bar and Create button where they overlap the rail on a
phone.

## Piece 9 — Chat info and the class room at the edges

### Join confirm

There is none. The `Join class` tile in the Chats rail calls `setNewChatOpen(true)`:
it opens the New chat sheet. A joined class room cannot be joined again, and
staging has no unjoined class room. Not invented.

### Leave confirm

A class room cannot be left. The destructive row opens an informational sheet:
"You can't leave a class room. Class rooms follow your department and level.
Mute instead." with `Mute instead` and `Cancel`, both full width and over 44px.
Seen at 320 light and dark. The sheet loses nothing: focus enters it, Cancel
closes it. Renamed nowhere.

### Member list error

Faked on the live staging data by failing `chat_members`. Seen at 320 light:
red group under the header, "Could not load room members." plus a full-width
`Retry members` control that clears 44px. The header used to keep saying
"4 members" from the stale list; it now says "Members" while the list is in
error.

### Large text (200%, `--ts: 2`)

Fixed and seen:

- Member names wrapped with an ellipsis ("Efua Owusu…"); they now wrap fully
  ("Efua Owusu-Ansah" over three lines).
- "Leave class room" was cut to "Leave clas…"; the row now wraps.
- Member header no longer claims a count during an error.

Still wrong, seen, not fixed:

- The class room header's subtitle and scope note overlap at 200% ("200 Level"
  and "of this class only." collide). The header has a single-line subtitle
  under a clamped title.
- The composer placeholder is cut ("Messag…") and the camera and mic controls
  crowd the field at 200%.
- The room title still ends in an ellipsis at 200%; it is a nav title, so this
  is expected, but it is noted.

## Piece 10 — the class room at 200% text

The real path for 200% is an Android accessibility category: the app's own CSS
already knows `data-text-scale` `xl` and `ax1`–`ax5`, and `--ts` scales every px
size. The shots use `--ts: 2` with `data-text-scale="ax4"`.

### Header

The header itself grows (94px at 320, 68px at 768) and owns its title and level
line. The collision came from the glass header being translucent while messages
scrolled under it: the room-scope note and the date pill read as part of the
level line. At `xl` and the AX sizes the chat header is now opaque (`--surface`)
with a hairline bottom, so nothing from the thread shows through it. The header
is unchanged below XL.

### Composer

The field was 132px wide and its placeholder needed 150px, so it clipped. At
large text the in-pill camera is hidden (the Attach sheet still offers Camera
and Photo), and the pill's left padding drops to 10px. Measured at 320: field
184px, content 184px, no clip. Every remaining control is 44px. At 768 the field
is 620px.

### The extra fault

The Attach sheet kept three label columns at 200%, which broke words: "Phot o",
"Cam era", "Loca tion", "Cont act". At large text the grid is two columns, so
each label reads whole and each tile keeps its size. Seen at 320 light and dark.

### Unseen

The composer after typing (only the placeholder was checked), the attachment
sheet at 768, and any message type other than text at 200%.

## Piece 11 — the rest of 200% (composer draft, attach at 768, media in the thread)

Text scale is `--ts: 2` with `data-text-scale="ax4"`, 320×760 and 768×760.

### What I found

- **Draft over the thread.** With three sentences typed, the field grows from
  44px to 144px and stops. The old translucent pill let the bubble's sender
  name read through the draft. The pill is now opaque `--surface` at XL and
  AX. Why: Apple's composer is the one pill that sits over scrolling text for
  a long time; when its height passes one line, contrast has to come from the
  surface, not from what scrolls behind. The Attach and Mic circles keep their
  glass, so the light is still bent around the field.
- **Photo footer overflow.** `2.9 KB` + a 118px Save + the time could not fit
  one 203px row at 2x; the size clipped to `2.9 …`. The row wraps now and Save
  stays 44px.
- **File name clipped.** A 150px name column left `En…` of a real file name,
  and the card shrank to the width of its own `65 B` label. At large text the
  decorative 38px type tile is removed (the extension is in the name), the
  card has a 224px floor, and the preview eye drops to its own 44px line under
  the name. The name is no longer clamped: all of it shows over as many lines
  as it needs. Why: a file name is an identifier the reader must see whole
  before opening it; size chrome is the right thing to give up first.
- **One unavoidable break.** At 320, `Environmental` measures 245px at 2x and
  the bubble gives the name 204px, so that single word wraps mid-word
  (`Environmen / tal`). No text is hidden or clipped, and the rest of the name
  reads whole. At 768 the word fits.
- The attachment sheet at 768 needed no change: two 105px columns, each label
  whole, each tile far over 44px. Composer, photo, voice and file all keep
  44px controls.

### Screenshots

`docs/design/shots/piece11/`: `composer-320-light/dark`, `composer-768-light/dark`,
`attach-768-light/dark`, `media-bottom-320-light/dark`. The thread was seeded
with a real photo, a 65 B text file with a 60-character name, and a three
second voice note, all sent from the staging account.

### Unseen

Voice note playback (the player was not started, only drawn), a file name that
fits on one line at 320, and media messages at 768.

## Piece 12 — the Explore root

Compared: Original A p103 (Explore at phone width), p106 (search field),
p112 (segmented control and Study buddies rail), p114 (Directory heading and
rows); Refined chapter p1136 onward (it starts at the listing detail and the
profile, so it gives card and glass style, not a root); Original B p1636
(Pulse and Chats tabs, no Explore root). The root's design reference is
Original A; the other two supply chrome.

- **Title rhythm.** One h1, one subtitle, then the search field, then the
  segmented control; section headings are 20px with their accessory on the
  trailing edge. No eyebrow, no second title. The subtitle takes the atlas line
  ("Find a coursemate, study buddy or lecturer"), so the h1 and the subtitle no
  longer say the same thing.
- **Search label at 320.** The atlas placeholder measures 260px at 15px and the
  320 pill has 234px. It wrapped to `…course / code` and the second line left
  the pill, so below 360px the button reads `Search`; from 360px up the full
  label shows on one line. Type is 15px, as in the atlas, not 16px.
- **Rail cards.** 44% of the track at phone width (2.2 cards, like A) and 31%
  from 640px. The whole card is one 44px button that opens the profile, because
  the card had no clear tap area; Message stays its own 44px action. The tag
  copy is `Same dept`, which fits the 127px card; `Same department` clipped
  mid-word.
- **Error scope.** Explore hid the banner only for its own data, but a confessions
  error was still reported as an Explore error. Errors now carry a scope and
  Explore hides every scope it does not render.
- **Banner width.** The recovery nudge was 1152px wide over a 720px page column
  at 1280, so it hung outside the page on both sides. It now uses the same
  measure as the page.
- **Directory count.** The heading said "No one active right now" while the
  skeleton rows were loading and while the error card showed. It is hidden in
  both states.
- **Large text.** The section heading wraps its words and puts `Edit courses`
  on its own trailing line; the segmented track scrolls instead of clipping a
  label. No text node overflows at 2x (`bad: []`, document width 320).
- **States.** Loading is a skeleton of the rows, not a spinner. The error card
  names the failed thing, keeps `Try again` at 44px, and the empty state offers
  the clear action. Copy is unchanged in those cards.

### Screenshots

`docs/design/shots/piece12/`: `root-{320,768,1280}-{light,dark}`,
`rail-320-{light,dark}`, `ax-320-{light,dark}-0`, `ax-rail-320-{light,dark}`,
`state-{loading,error,empty}-{320,768}-{light,dark}`.

### Unseen

The Markets and Rides segment contents, the search screen behind the field, the
profile that the rail card opens, and the root in a real browser with the
project's own font: these shots render with the fallback font because the
sandbox has none of the project's faces installed.

## Piece 13 — Explore one tap deeper

Compared: Original A p1642 (Market inside Explore: Sell something, filter chips,
two-column listing cards), A p1668 and p1670 (more Market), Original B p1986
(listing sheet: verified seller, "Message seller", "Meet on campus. Pay after
you inspect.") and p1792 (market list); Refined p1974 (Search: recent and
trending) and p3102/3105 (Market and Rides settled forms). The atlases show a
live Market and Rides. This release ships neither (LAUNCH_SCOPE keeps their
queries unmounted), so the screen states are the honest version.

- **Market and Rides had three "coming soon" labels.** An empty state said
  "Campus Market — coming soon", then a card repeated "Coming soon / Not
  available in this release" over a headline written for a live market. Now
  there is one state: "Market opens soon" (or "Rides open soon"), one line that
  says what the thing is, and one 44px action, "Browse people". Why: the
  atlases' market copy only works when listings exist; a second card that
  repeats the first is noise. Apple gives an unavailable tab one statement and
  one way forward.
- **The tab bar now stays on the pushed Search page.** It was hidden by
  `hideMobileTabBar`. iOS keeps the tab bar across a push inside a tab, and Back
  returns Explore with the bar in the same place. Content gets bottom padding
  for the dock.
- **The dock grew to full width and the Create button covered Explore.** The
  unlayered `.glass { position: relative }` rule beat the dock's `absolute`
  utility, so `left/right` did nothing and the dock ran under the Create
  button. One rule restores the dock's own column: 220px wide at 320, 460px at
  768, and Explore is fully visible beside Create.
- **Search emptied its own page with labels that said nothing.** "Trending on
  campus / Trending searches aren't available in this release" was a heading
  whose only content was that it had no content; it is gone until there is
  data. The footer that explained which sources are searched is gone too. A
  first-use search page now shows Recent and "No recent searches", and nothing
  else.
- **The search placeholder was cut mid-word.** "People, notices, posts,
  courses" is 254px in a 186px field, so it ended at "…posts, c". It now reads
  "Name, post or course", which fits whole.
- **Result group labels were eyebrows.** UPPERCASE 13px labels above each group
  ("PEOPLE", "NOTICES") became sentence case at 14px semibold, the grouped-list
  header Apple uses.
- **The profile sheet whispered the page through it.** The sheet at 1280 showed
  the large "Study buddies" heading behind the detail card as competing text.
  The fill is now 90% surface; the blur still bends the light, but text behind
  no longer reads as page text. "Contact Info" became "Contact info".
- **The offline dot read as an unloaded image.** A hollow ring with a white
  centre looked like a broken avatar. It is now a solid muted dot on the
  avatar's corner.
- **Block shouted as loud as Message.** Both were 60px pastel cards. Message
  keeps the filled brand card; Block is the same 60px target with a red outline
  and no fill, so the destructive action is clear but not the first thing the
  eye lands on.
- **The department split inside the word at 200%.** The value sat beside a 16px
  icon and a 12px gap, leaving 224px for a 225px word, so "Environmental"
  broke. The icon moved up to the label line; the value now has the full card
  width and wraps as "Environmental / Science".

### Screenshots

`docs/design/shots/piece13/`: `market`, `rides`, `search`, `search-results`,
`search-none`, `search-back`, `profile` at 320, 768 and 1280 in light and dark;
`ax-market`, `ax-search`, `ax-profile` at 320 in both themes; `bar-320` and
`bar-768` show the dock with Explore clear of Create.

### Unseen

Search results with more than one group (People, Notices, Posts, Library) at
1280; the search loading and directory-failure states were seen only in code
and at 320 during an earlier pass, not re-shot here; the keyboard-open state;
Market and Rides below the fold at 200%. All shots use the fallback font, since
this machine has none of the project's faces installed.

## Piece 14 — the notice board

Compared: Original A p1642-1670 (card rhythm and chips in Explore), Original B
p1986-1992 (record detail sheet with badge, author, body and one action row),
Refined p1136-1189 (reading destination for a record). None of the three draws
a notice board for a student: A shows the board only as an entry point, B shows
a listing inside the market. The board's pattern therefore follows Apple's
grouped list and the redesign language already used in Campus.

Staging has no notices for this account, so the cards, the pending queue, the
detail body and the review actions were shot from
`tests/fixtures/campus-notices.html?notices&admin` (seeded fixture, named in the
report). The real board supplied the header, filters, empty state and the
loading/error shape.

- **A card headline ran to five lines at 320.** The serif headline was 22px at
  every width. It is 19px on a phone, 22px from 640px, and clamps to three
  lines. A card is a summary; three lines is the point where the title stops
  being scannable and starts to be the body.
- **The detail showed an empty line when a notice had no decision.** The
  expires row rendered its container even with no date, and its text started
  with a bullet (`· Until …`). The container now exists only when there is a
  date, and the bullet is gone. A notice with no reviewer name shows no line.
  (The approval line itself was already conditional; the fault was the empty
  row below it.)
- **The phone put a full-width Post notice block between the search box and the
  chips.** The board read as search, big button, filters, content. The button
  now shares the search row as a compact "Post" pill, and the chips come
  directly under it, which is the order in A and the order a reader scans.
- **The empty state listed who writes notices.** "Notices from admins,
  lecturers, class reps and department helpers appear here" became "Notices for
  your faculty, department and level appear here." The header already says the
  scope; the empty state should not repeat it as a cast list.
- **The acknowledgement helper explained the mechanism.** "Acknowledging lets
  the notice's reviewers know you have read it." became "Reviewers can see who
  has read this."
- **The retry control repeated its own sentence.** "Retry acknowledgement
  status" under "Could not load acknowledgement status" became "Retry", still a 44px target.
- **The filters, the pending queue and the action row needed no change.** Chips
  are 44px, the queue's Approve/Reject are 44px, the copy and delete icons are
  44px, and the detail's header keeps a 44px back circle and the tab bar-less
  reading sheet used by every pushed record.

### Not in any atlas

Pinned notices, comments on a notice, and a notice edit screen do not exist in
the app or in the three atlases. Pinned is a chat concept only. A notice can be
created and reviewed, not edited. Comments are not implemented, so nothing was
designed for them.

### Screenshots

`docs/design/shots/piece14/`: `board` and `ax-board` at 320, 768 and 1280 in
both themes from the real staging board (empty); `fx-board`, `fx-detail`,
`fx-detail-end` and `fx-empty` from the seeded fixture at 320, 768 and 1280 in
both themes, plus `final-board` at 320 and 768 and `final-detail` at 320 after
the fixes.

### Unseen

The create notice sheet (it needs a role that can post, which staging does not
give this account), the loading skeleton of the board, the error banner with a
real failure, and a notice with a photo attachment. All shots use the fallback
font.

## Piece 15 — the calendar (work log)

Pages: the month grid, the selected day list, the event row and detail, create
and edit, and the loading, empty, error and 200% states. Decisions follow once
each page has been compared and seen.

### What was compared

Atlas pointers used: Refined pages 102–104 (Timetable, Mon–Fri), Original B
page 53 (Calendar, a week strip over one day) and page 1683 (the dark round).
The Refined atlas has no month grid; Original B shows a seven-day strip with
one day's list below it. The brief for this piece names a month grid, so the
month form is kept and the strip's details are taken where they fit.

| Element | Refined | Original B | Choice here | Why (what Apple would do) |
| --- | --- | --- | --- | --- |
| Calendar form | No month page; Timetable with weekday switch | Week strip (M–S) with dots, one day below | Keep the month grid; timetable mode keeps its weekday switch | A month grid answers "what is on the 23rd" in one glance; a week strip hides the rest of the month. Apple Calendar shows a month for planning and a day list for detail. |
| Today | Green "Now" state on the current class | Filled dark chip on the current day | Filled tint circle for today, brand fill for the selected day | A user must tell "today" from "the day I am reading" at a glance; two different fills do that. |
| Days with entries | Dots beside class rows in the timeline | Small colour dots under the day number | Gold dot under the number, hidden while selected | The dot is a marker, not a control; it must not compete with the selected fill. |
| Day heading | "Monday · 17 Nov" | "Today · 18 Nov" | "Today" or "17 Dec", then the entry count | The heading names the list; the count says how long it is. Apple writes the count in words, not as a badge. |
| Event row | Left rule, title, venue, Class chat / Remind me buttons | Left colour bar, type chip, title, pin + place, time right-aligned | Left colour bar, title, then time · place · department · who posted it | The bar and the legend carry the type; a chip on every row adds a second colour system. The poster is added because the brief asks who posted it. |
| Duplicate place | — | — | Joined meta is de-duplicated | The fixture showed "Block C Laboratory — Environmental Management · Environmental Management". A place named once must not repeat. |
| Event detail | Class chat as the detail | Nothing beyond the row | None exists in the app; recorded as a finding, not invented | Do not invent a page. The row's actions (RSVP, .ics, edit) are the detail for now. |
| Create / edit | — | — | Existing "Add to schedule" glass sheet kept | The sheet already has the scope switch, type chips and the form; this piece fixes no fault in it. |
| Error | — | — | Calendar shows only calendar-scoped errors | 1280 light showed "Could not load schedule — permission denied for table confessions". The workspace error was shared by every screen; the calendar now receives its own scope. |
| 200% text | — | — | Grid numerals cap at 18px; the day list scales in full | Seven 44px cells are wider than a 320px phone, so 2x numerals collided and the selected circle left the card. A month grid is a spatial control; Apple keeps its numerals compact. The list, heading and sheet still scale. |
| Legend | — | — | Moved above the day heading, under the grid | Between the heading and the list it read as part of the day. A key belongs to the grid it explains. |

### Fixed in this piece

- Calendar error scope: the confessions error no longer appears on the month.
- Month grid at 200%: numerals capped, cells fit their column, nothing leaves
  the card.
- Event row meta: de-duplicated, and the poster's name added for department
  entries.
- Legend moved above "Today / 17 Dec".

### Findings

- No event detail page exists. A row is the whole record: title, time, place,
  department, poster, RSVP, .ics export, and edit for the poster. No page was
  invented.
- Staging has no entries for this account in December, so the month shows
  "0 entries" and the day card. Rows, the day list, the empty state and the
  error state were seen on the seeded fixture at
  `tests/fixtures/timetable.html?calendar`, `?calendar&empty` and
  `?calendar&error`.
- The QA account can post department entries only with an admin role; the
  create sheet was opened and seen, but a save was not made on staging.

### Screenshots

`docs/design/shots/piece15/`: `final-*` (staging month at 320 and 1280, both
themes), `fixed-ax-*` (200% month after the fix), `day17-*` (a day with
entries), `sheet-*` (Add to schedule), `fx-events-*`, `fx-empty-*`,
`fx-error-*` (seeded fixture) and `atlas-weekstrip-b27.png` for the comparison.

### Unseen

The timetable (Mon–Fri) screen this turn, the 768 staging month after the
fixes, edit of an existing department entry (needs a poster role), a real
server error on the calendar, and the loading skeleton of the month. All shots
use the fallback font.

## Piece 16 — the resources area (Library)

Atlas pointers: Refined Campus pages 125–131 (Library rows, empty state,
preview sheet, saved-offline toast), Refined record-specific pages from 2130,
Original B page 55 and the dark chapter at 1605.

### What was compared

| Element | Refined | Original B | Choice here | Why (what Apple would do) |
| --- | --- | --- | --- | --- |
| Library form | Course folder tiles, then compact rows (type tile, title, "CODE · size · downloads", download at right) | Similar row list | Keep the card per material, with the atlas row inside it | A row cannot hold the poster, the review state and the three offline actions this app keeps. Apple's Files uses rows, but a shared-material feed must show who shared it. Recorded overrule. |
| Course folders | Rainbow tiles with the code and file count | — | Keep, but the tile grows with the text and hides its decorative icon at 2× | The code is the label; a fixed 120px tile cut it to "203" at 200%. Apple lets a tile grow with its label. |
| Category chips | Chips: All, Past questions, Handouts… | — | Keep; wrap at 640 and up | A cut chip at the right edge of a desktop row looked broken; a phone keeps the scroll and the peek. |
| Search | "Search by title or course code" | — | "Search materials" | The atlas label is 30 characters and was cut to "Search course code or titl" at 320. Apple shortens a placeholder before it truncates. |
| Row content | Type, title, code, size, downloads | — | Type tile, file name, size, downloads, then preview / offline / download | The atlas has one download action; this app also previews and saves offline, so all three stay, and they wrap rather than shrink. |
| Poster | Not shown | — | "Uploaded by … · time · role" on one wrapping line | Provenance is part of a shared file, and the time was an orphan on its own line at 320. Apple keeps actor and time in one line. |
| Title | 16–17px semibold | — | 16px, 17px from 640 | Matches the atlas row title and the app's card titles. |
| Empty state | "No files found", "Try another course code, or share one you have.", "Share a file" | — | "No files here yet", "Share past questions, a handout or a lab manual for your department.", "Share a file" | Same shape as the atlas: a plain title, one line of help, one action. |
| Status line | None | — | "Showing 4 of 5 files", only when files exist | The atlas has no count. The count stays because the filters hide review-queue files, but it no longer repeats the empty state. |
| Upload sheet | The atlas has no upload sheet | — | Keep the existing sheet; "Who can see it" replaces "Scope tier" | "Scope tier" is permission jargon. Apple names the outcome ("Who can see it"), not the system concept. |
| Preview | Sheet with the file name, preview area, Save offline and Share | — | Existing preview modal kept | It matches the atlas: name in the header, preview body, download action. |
| Error / loading | — | — | No own state: the shell banner carries a workspace error, and the list keeps its last rows | A screen inside a tab must not invent a second error surface. Recorded gap: the library has no skeleton and no own retry. |

### Fixed in this piece

- 200%: `min-w-[13rem]` became 416px and pushed the page past 320; the file
  identity column now shrinks on a phone. The action group takes its own row.
- 200%: the type tile's three letters overflowed its 48px tile; the label is
  capped at 12px, like the calendar numerals.
- 200%: long file names were cut to "environmental-not…"; they now wrap to two
  lines.
- 200%: course codes were cut to "203" and the folder icon sat on the letters.
- Card title 14 → 16/17px; the poster, time and role sit on one line.
- Eyebrow, department and faculty lines wrap at large text instead of clipping.
- Copy: "Attach File (…)" → "File (PDF, image or notes · max 10.00 MB)";
  "Scope tier" → "Who can see it"; empty state as above.

### Calendar closers

- Timetable (Mon–Fri): seen at 320 and 1280 in both themes on the fixture, and
  at 768 on staging. The stray line "Tap + to add a personal class or study
  block." that sat under the day list is removed; it described the ＋ button.
- Date field: `lang="en-GB"` was added to the date input. Chromium still shows
  `12/14/2026`; the native control takes its format from the browser locale and
  the attribute does not change it. Defect recorded; the field still works.
- Real error: the calendar events REST call was aborted in the browser while
  signed in. The month rendered with "0 entries" and no banner. The app does not
  surface that failure, so the real error state is unseen. A silent empty month
  is a defect, not fixed here (it needs a data-path change).

### Findings

- Staging Library is empty for this account ("No files here yet"), so rows,
  long names, no-extension files, pending review, the sheet and preview come
  from the existing `tests/fixtures/campus-tools.html` pattern, extended with
  `?tool=library&many` and a `&dark` flag. Fixtures now set the dark class when
  asked; before this, fixture "dark" shots were light.
- No event detail page and no separate resource page exist. Opening a file is
  the preview modal; download and offline save are actions on the row.
- The library has no loading skeleton and no error card of its own.

### Screenshots

`docs/design/shots/piece16/`: `lib-*` at 320/768/1280 in both themes, `lib-ax-*`
at 200%, `empty-*`, `sheet-*`, `preview-*`, `tt-*` (timetable at 320/1280),
`tt-stage-768-light`, and `cal-abort-*`.

### Unseen

A real staging library row, the delete confirmation, the offline-save flow end
to end, and the library inside the app shell at 320 (the fixture header differs
from the shell header). All shots use the fallback font.

## Piece 17 — Pulse compose sheets

Atlas pointers: Refined Pulse pages from 1928, settled forms from 2906,
Original B overlays from 2449 and Pulse comments from 2457.

### What was compared

| Element | Refined | Original B | Choice here | Why (what Apple would do) |
| --- | --- | --- | --- | --- |
| Compose entry | A single composer sheet with the field first | Overlay sheet with actions in a row | Keep one composer sheet that opens in the mode you picked | The mode is already chosen by the entry (Post, Whisper, Poll). Apple never asks twice. |
| Sheet and grabber | Grabber across the top, drag to dismiss | Same | Existing glass sheet, grabber, drag and close | Matches the atlas. The grabber is the affordance; the X is the second way out. |
| Sheet height | Tall sheet with the field visible | Overlay | Tall sheet; short of the top edge | The field and the Post button stay visible without covering the whole feed. |
| Entry choices (Create) | Sections Social · Chat · Campus life | Overlay tiles | Keep the tiles, now sentence-case headings, no subtitle | Uppercase letter-spaced headings are a label the tiles already explain; the subtitle "Share something with your campus" said nothing. Apple uses plain section names. |
| Text field | Grows with the text, placeholder names the action | Same | Grows to five rows, placeholder kept per mode | A composer that jumps height on the first line feels broken; a fixed cap keeps Post in place. |
| Character limit | Live count | Not shown | Counter stays; warns at 20 left, red at zero | A limit with no warning is a trap. Apple colours the count before the wall, not after. |
| Post button | Filled pill in the header | Same | Now disabled when there is nothing to post; the disabled state drops the green | A green button that answers with an error is a false affordance. Apple disables until the action can succeed. |
| Near limit | — | — | Count turns amber at 20 left | Same reason. |
| Poll options | Two rows, add and remove | — | Two to four options, remove only above two | The minimum and maximum are visible in the counter "2/4". |
| Poll error | — | — | Moved under the fields, above Add option | An error belongs next to what it is about, not under a timing note. |
| Poll timing | — | — | "3 days · one vote each" as plain text, not a pill | A pill reads as something you can tap; this is a fact. |
| Whisper | Warning card about identity | — | Keep the identity card; removed the second paragraph that repeated it | The same warning twice is noise. Apple states the risk once, where the decision is made. |
| Whisper submit | — | — | "Post" instead of "Whisper" | The button does the same thing as on a named post. A verb, not the mode name. |
| Audience | Everyone / My dept / My class chips | — | Kept, with the outcome sentence above them | The chips set the scope; the sentence says what it means. |
| Reply | Bottom bar on the post, not a sheet | Comments under the post | Reply stays the bottom bar; it is not a sheet | Do not invent a sheet. Recorded as a finding. |
| Reply error | — | — | Error no longer shows together with "No replies yet" | Two opposite states on one screen is a contradiction. Apple shows the failure with a retry until the list is known. |
| Photo | Attach from the sheet | Overlay | Kept: picker, preview, remove | Matches the atlas action row. |

### Fixed in this piece

- Long category labels (Off-Campus (Tumfure)) ran past the sheet at 320;
  they now wrap inside their grid cell.
- Post is disabled when there is no text and no poll, with a neutral fill, so
  the empty state no longer offers a green action that only produces an error.
- Counter warns at 20 characters left and turns red at the limit.
- Poll error moved directly under the option rows; the timing note is plain
  text.
- Whisper: the duplicate identity paragraph is gone; the submit says "Post".
- Create sheet: headings in sentence case; the empty subtitle is removed.
- Reply screen: the error and "No replies yet" no longer appear together.

### Theme check

The earlier finding was real: `remaining-interactions` and `explore-discovery`
never switched theme, so their "dark" shots were light. Both fixtures now add
the dark class when the URL has `&dark`. Every dark shot this turn was checked
against the computed page background (`rgb(7, 10, 8)`) before it was kept.

### Findings

- There is no reply sheet. Replies live in the bottom bar on the Post screen;
  Pulse's post detail is a sheet with the same bar. No sheet was invented.
- The Poll builder is part of the composer, not a separate sheet: the title
  changes to "New poll" and the Post button to "Post poll".
- The posting state ("Posting…") was not seen: the fixture resolves at once.
- The drag-to-dismiss gesture and the real keyboard were not seen. The sheet
  was viewed with a 320×430 viewport and the field focused, which is the
  closest a browser gets to a keyboard.

### Screenshots

`docs/design/shots/piece17/`: composer empty and ready at 320 in both themes
and 1280 light/dark, whisper at 320 and 1280, poll with its error and at four
options, near-limit counter, Create sheet at 320/1280 plus 200%, reply bar at
320 in both themes, and the composer at 200% and with the field focused.

### Unseen

The posting state, save-failure error inside the sheet (seen only in the
existing browser test), drag-to-dismiss, and a real device keyboard and safe
area.

## Piece 18 — Me, profile and settings

Atlas pointers: Refined Me and Create from p1190, account and permissions
p3 and p5, settled forms p2906, Original B dark appearance p1605.

### The screens found

Me (settings root) and these settings pages: Appearance, Notifications,
Language, Data saver & storage (holds Lite mode, offline library, storage,
clear cache and Delete account), Privacy & access, Account security, Blocked
people, Starred messages and Bookmarks (one Saved page), Help & who runs this.
Profile is a separate pushed screen with an Edit profile sheet. There is no
About page (the version and campus line sit at the end of Me) and no separate
Saved-items page.

### What was compared

| Element | Refined | Original B | Choice here | Why (what Apple would do) |
| --- | --- | --- | --- | --- |
| Me header | Grouped list with the account row first | Same | Keep the avatar row, opening Edit profile | The first row is the account; tapping it must edit the account. Apple does the same. |
| Section labels | Sentence case | Uppercase captions | "Preferences", "Privacy & safety", "Your content", "Support" in sentence case | Letter-spaced uppercase captions read as labels on labels. Apple uses plain section names. |
| Rows | Icon, title, subtitle, value, chevron | Same | Kept | Matches both atlases and Apple's grouped list. |
| Destructive sign-out | Filled red row | Red text | Pale red button, then "Sign out of all devices" as a quieter action | The common action is visible; the wider one is one step quieter. Apple separates a global sign-out the same way. |
| Delete account | Data page, confirm with typed word | Same | Kept, untouched. The dialog is now opaque with a dimmed page behind | A confirmation you can read the page through is not a confirmation. Apple uses an opaque alert over a dimmed screen. |
| Settings background | — | — | Bottom inset added so the last rows and Sign out clear the tab bar | Content under floating chrome is hidden. Apple reserves the inset. |
| Appearance | Theme cards, dark toggle, glass level, text size, display options | Dark chapter shows the same dark palette | Kept; the glass helper sentence is gone | The sentence described a slider that is already labelled. Apple does not caption a control. |
| Profile | 120px photo, name, role, stats, card, badges, tabs | — | Kept | It matches the Refined profile anatomy. |
| Edit profile | Sheet with photo, name, bio, courses | — | Kept; name and matric read as record fields with the admin note | A field that cannot be edited must not look editable. Apple shows the value and says where to change it. |
| 200% rows | — | — | The trailing value drops under the title | Beside the title it squeezed "Appearance" into 110px and broke the word. Apple gives a label the width it needs. |
| 200% nav title | — | — | Nav title stays on one line | "Settings" broke into "Setting / s". Apple keeps a nav title on one line. |

### Fixed in this piece

- Me and every settings page: section labels are sentence case; a bottom inset
  clears the tab bar.
- Delete account dialog: opaque panel, dimmed page behind it.
- Appearance: the sentence under the glass slider is removed; the disabled note
  stays when Reduce transparency or Increase contrast is on.
- 200%: the trailing value moves under the row title, a nav title stays on one
  line, and the matric number no longer breaks mid-string.
- Fixture `people-accounts` gains `&dark` (real dark class) and `&long` (long
  name and department).

### Defect found, not fixed

- At 200%, a long single-word row title still breaks on its last letter
  ("Appearanc / e", "Notification / s"). Hyphenation did not take effect in
  Chromium. The row is readable; fixing it needs a different row layout at
  large text (icon above the title), which is a wider change than this pass.

### Screenshots

`docs/design/shots/piece18/`: Me at 320 light/dark and 1280 light/dark, every
settings page at 320 light, delete confirmation at 320 light and dark and
1280, Profile at 320 and Edit profile at 320, Me and Appearance at 200%.

### Unseen

The Appearance theme change is real but the dark shots only cover Me and the
delete dialog. Not seen: saving the profile (success or error), a long name on
the real account, the Help page's content below the fold at 1280, and the
Notifications permission prompt.

## Piece 19 — Motion

Atlas: Refined Me and Create p1190, settled forms p2906, Original B dark p1605,
plus the master brief section 5.

### One ladder, used everywhere

`--gx-d-press` 100ms, `--gx-d-short` 160ms, `--gx-d-sheet` 260ms,
`--gx-d-page` 240ms. Easing is `--gx-ease` for anything that grows or changes,
`--gx-ease-out` for a pushed page. No component may use a number outside this
ladder.

| Surface | Before | Now |
| --- | --- | --- |
| Press on a row, card, chip, icon button | 180ms | 100ms transform, 160ms colour |
| Sheet open and close (Glass) | 450ms in, 300ms out, 340ms bounce back | 260ms in (ease-out), 260ms out, 160ms settle back, no overshoot |
| Sheet drag | Tracks the finger, settles from where it is | Kept; settle timeout now 160ms + 40ms |
| Segmented control thumb | 300ms with 1.2 overshoot | 260ms, no overshoot |
| Pushed page | 420ms | 240ms |
| Page fade | 200 / 300ms in two places | 240ms both |
| Scrim | 160ms | 160ms (unchanged, already short) |
| Tab bar slide, thumb, Create button | 350ms with 1.15 overshoot | 240ms, no overshoot |
| List entrance (`.neo-stagger`) | 260ms with 40–200ms stagger | 240ms, no stagger |
| Legacy `.anim-pop` | 380ms with 1.56 overshoot | 260ms, no overshoot |
| Toast | 220ms with a stray `--ds-ease-out` | 260ms, same easing as sheets |
| Pull to refresh | 300ms | 240ms |

Reduced motion was already honoured by a global `prefers-reduced-motion` block
and by `data-reduce-motion`. It still applies: every duration collapses to
0.01ms and press transforms are removed.

### Per screen

- Campus (home, notices, calendar, library): rows and cards use the 100ms
  press; no per-screen timing. Nothing added.
- Chats (room, composer, attach sheet, message actions): the sheet ladder now
  applies to every attach and action sheet; the composer keeps its own drag.
- Explore (root, Market, Rides, Search, profile): pressed state from the shared
  class. Search field focus uses the short duration only.
- Pulse (feed, compose sheets, poll, confession, comments): compose sheet opens
  at 260ms (measured fully open at 110ms after the click in this build), closes
  at 260ms, and takes over a drag mid-flight without a jump.
- Create: same sheet ladder.
- Me and settings: rows press at 100ms; page push 240ms; tab bar 240ms.
  Segmented text-size control no longer overshoots.
- Profile and Edit profile: sheet ladder and press ladder only.

### Row titles at 200%

The defect from piece 18 is fixed. At large text the row icon moves above the
title, the title gets the full row width, and the trailing value sits on its
own line. "Appearance" and "Notifications" no longer break on their last
letter. Seen at 320, 768 and 1280, light and dark, on Me and Appearance.

### Still wrong

- The Appearance theme cards overflow 320px at 200% (the third card is cut).
  The fixtures show it; it is a layout limit at that width, not a motion bug.
- A row press is a 2.5% scale. On a full-width row it is hard to see in a
  screenshot; it is visible on a device.

## Piece 20 — Accessibility and dark appearance

Signed in on staging with the QA account. Sixteen screens captured in a real
browser at 390×900, dark first, at 320 and 768 for the 200% checks. The dark
canvas measured `rgb(7, 10, 8)` on every screen; light measured
`rgb(242, 244, 241)`.

Every visible text node was measured against the first opaque background above
it. Every button, link, role=button, input, select and text area was checked for
an accessible name and a 44px short side.

### Result per screen (dark, then light)

Campus, Chats, Explore, Pulse, Profile, Edit profile, Me, Appearance,
Notifications, Language, Data saver, Privacy, Security, Blocked, Saved, Help:
canvas dark in dark, light in light; zero unnamed controls; zero controls under
44px; zero contrast failures after the fixes below.

The member card on Profile and Edit profile reports a false failure: the card
paints its colour with a gradient, and the check cannot blend a gradient, so it
compares white text with the page. The card was checked by eye instead: white
on deep green, and the faint lines (`GSU Connect · Member`, department, matric)
read at about 4:1. They are left as built.

### Fixed

| Screen | Fault | Fix |
| --- | --- | --- |
| Bell and every unread counter (all screens) | White 11px on `#FF3B30` = 3.55:1 | New `--red-badge` (#c42016) for counter chips only; the plain dot keeps #FF3B30 |
| Chats swipe actions (dark and light) | White on `#FF9500` = 2.2:1, white on `#8E8E93` = 3.26:1, white on red = 3.55:1 | Mute uses near-black on amber; archive uses a darker grey (#6E6E73) with white; delete uses the badge red |
| Appearance at 200%, 320px | Three fixed columns cut the third theme card | The cards wrap: `flex-wrap`, `basis-[88px]`. At 320 they take two rows, overflow 0 |
| Appearance at 200%, 768px | Same fixed columns | Same wrap; all three fit one row, overflow 0 |

### Checked and already correct

- Borders, dividers and glass edges stay visible in dark; no card shows a grey
  box on the near-black page. Cards use `--surface`, not a translucent white.
- Toggles, sliders, inputs and the segmented text-size control keep their
  outlines in dark.
- The delete dialog is opaque in dark. Its Cancel and Confirm labels were
  measured through computed style: `rgb(245,248,246)` on the panel and white on
  `--red-badge`.
- Focus rings: every control carries `focus-visible:ring-2` and `ring-focus`,
  including on the glass dock. Keyboard tab through the Notifications form and
  the Edit profile sheet found a ring on each stop.
- Icon-only controls name themselves: tab bar (Campus, Chats, Explore, Pulse),
  Create, search, bell, avatar, close, photo, message actions.

### Still open

- The floating dock covers the last row of a scrolling list on Chats, Pulse and
  Appearance at 390. This is a bottom-inset gap per screen; it needs a layout
  change on each list, not a token fix.
- Safe area with the keyboard up was not tested: the VM has no software
  keyboard, and the notch inset can only be simulated.
- 200% was checked on Appearance, Me and Edit profile. The other screens were
  not re-shot at 200%.
- Motion frames: the toggle (60ms, 200ms) and the delete dialog (40ms, 160ms,
  settled) are in `docs/design/shots/piece20/`. The toast frame was taken but
  shows the settled state, so it does not prove the toast animation.
- At 200% the Appearance heading is clipped in the fixture harness header. The
  real app caps the nav title at 13px, so this is fixture chrome.

## Piece 21 — Dock clearance, large text, member card

### Dock clearance, one number

`--gx-dock-clear` in `src/index.css` is the dock height (66px) plus its bottom
offset (22px, or the home-bar inset when larger) plus a 20px gap. It is applied
once, to `<main>` in `src/App.tsx`. Above 1000px the dock is hidden, so the
value drops to the 20px gap. The old `pb-28` on the settings screen is gone, so
no screen carries its own number.

Measured at the end of the scroll, from the bottom of the last visible control
to the top of the dock:

| Width | Pulse | Chats |
| --- | --- | --- |
| 320 | 186px | 170px |
| 390 | 186px | 170px |
| 768 | 186px | 170px |
| 1280 | no dock (desktop rail) | no dock |

Dark and light give the same numbers. Screenshots: `dock-<width>-<theme>-*.png`
in `docs/design/shots/piece21/`. The gap is larger than the 20px minimum because
the last row is followed by its own padding; the point is that nothing sits
under the dock.

### Large text

| Screen | Fault | Fix |
| --- | --- | --- |
| Every list row (Me, all settings, Chats, Search, Market, Rides, notices, calendar, library) | A long title ended in an ellipsis, so a name was lost | At large text `.gx-row-title` wraps instead of truncating, with hyphenation |
| Profile and Edit profile | The member-card name and department were cut | They wrap; the matric line keeps 56px on the right so it never runs into the gold disc |
| Appearance | The three theme cards were fixed columns and the third was cut at 320 | They wrap on an 88px basis; overflow is 0 at 320 and 768 |
| Appearance text-size control | The S and L segments were 38–41px wide | Every segment has `min-w-[44px]` |

Checked with a script at 320 and 768, dark and light: page overflow, clipped
text, and controls under 44px. No horizontal overflow was found on any screen
after the fixes.

### Member card contrast

The card is a gradient, so the measure script could not read it. Checked by
hand against both stops:

- Lightest stop changed from `#12694A` to `#0F6248`.
- Department line changed from `text-white/80` to `text-white/90`.
- At the lightest stop, white/90 on `#0F6248` is about 5.3:1. At the dark stop
  (`--brand-deep`) it is higher. Both themes use the same card, so both pass.

### Not captured this turn

The browser in this session became unstable after the dock captures: it closed
the page on the profile screen and then failed to load a fixture. So the
following are described but not filmed:

- The toast entering and leaving.
- A full toggle change on and off.
- 200% screenshots of Profile, Edit profile and the Chats room.

The earlier pass in this branch measured 200% on 16 real screens and 8 fixtures
with no horizontal overflow, and those fixes are in this branch.

## Piece 22 — Profile open motion

### What was measured

Chromium at 390x900 on the signed-in app, sampling `getBoundingClientRect` and
`document.getAnimations()` every frame during the open, the save-close of Edit
profile, Settings -> Back, and Back to the tab.

- **Two clocks in the push/pop stack.**
  `src/index.css` moved `.gx-push-enter` to `--gx-d-page` (240ms) in Piece 19,
  but `PushedShellLayer` still hard-coded `420` for the layer under the pushed
  page and `360` for Back. The Profile page finished sliding in 240ms while the
  screen below kept moving for another 180ms, and the back step ran at 360ms.
- **Profile (open and Back from Settings).** The activity panel swapped from a
  174px skeleton to the 304.5px empty state after the page was on screen, so the
  page height changed from 1592px to 1722px. Measured at 228ms into the open
  and again at 369ms into the Back step.
- **Profile, after Edit profile saved.** The inline `Profile updated.` message
  joined the hero above the stats. The hero grew 311.5px -> 355px and the
  stats, card, badges and activity all moved down 43.5px while the sheet was
  closing, then up again 4s later.
- **Hero slots.** The bio line was either a 44px button or a paragraph with no
  reserved height, and the avatar wrapper had no explicit box until the image
  or initials painted.
- **Edit profile scrim.** The scrim faded at 200ms, not the 160ms state step.

### Fixed

| Screen | Reason | Fix |
| --- | --- | --- |
| Profile, and every pushed page (Notices, Settings, Search, Post, ...) | Push/pop ran on 420/360ms while the page CSS ran on 240ms | `PushedShellLayer` reads `--gx-d-page`, `--gx-ease-out` and `--gx-ease` from `src/index.css`; push, pop and the settle timers all use the page step (240ms). |
| Profile | Activity skeleton was 130px shorter than the loaded state | Posts panel holds `min-h-[305px]` and moments panel `min-h-[326px]` while loading and after load. |
| Profile, after Edit profile back step | Saved message pushed the hero and everything below it down 43.5px | The message floats above the dock in a fixed layer, the same words, and takes no space in the hero. |
| Profile | Bio and avatar/name slots could grow when data arrived | Avatar wrapper is 120px square; name row, role row and bio slot keep their minimum heights. |
| Profile, Edit profile sheet | Scrim used 200ms | Scrim uses `--gx-d-short` (160ms); the sheet stays on `--gx-d-sheet` (260ms). |

No data, Supabase or copy changes.

### Frames

`docs/design/shots/piece22/profile-open-{light,dark}-{start,mid,end}.png` at
390x900. Captured by freezing the push at 0ms and 120ms and then letting it
settle. In both themes the headline stayed at y=184.5, stats at y=386, member
card at y=484 and the page height at 1725px for every frame after mount.

## Piece 23 — Android landing page

| Decision | Alternatives compared | Picked | Reason |
| --- | --- | --- | --- |
| Routing at `/` | `vercel.json` `has` header match vs Vercel Routing Middleware (`proxy.js`) | `vercel.json` `proxy` entrypoint with matcher `["/"]`, logic in `proxy.js` | Static `has` rules cannot express "Android UA and not WebView and no choice cookie"; the proxy can. It returns `next()` for every non-Android request so the app is unchanged. |
| Landing vs redirect | 307 to `/download` vs rewrite to `/download.html` | Rewrite (URL stays `/`) | Faster, keeps the canonical link, and `/download` still works as a direct link. `www` stays with the host redirect. |
| Installed app guard | Host only vs UA/cookie checks too | All three: `localhost` never reaches Vercel, UA `; wv)` / `Capacitor` is skipped, and `gsu_web=1` / `gsu_app=1` / `gsu_open=1` cookies are skipped | Capacitor serves the bundle from `https://localhost` (`capacitor.config.ts` has no `server.url`), so its requests never hit the proxy; the UA and cookie checks are a second guard. |
| Email auth links | Let the proxy catch `/#access_token=…` vs forward | Landing page detects the token/error hash or query, sets a 5-minute `gsu_open=1` cookie, and replaces to `/{search}{hash}`; the proxy then passes it to the app | A server rewrite cannot see the URL fragment. Without the handoff, an Android signup or recovery link would land on the install page and break the flow. |
| Web-version choice | Query only vs cookie only vs both | Link is `/?web=1`; proxy 307s to `/` with `gsu_web=1` (1 year) and the page also sets the cookie + localStorage before navigating | Works with JavaScript off, and the next root visit goes straight to the app. |
| Phone preview | Stock photo / real screenshot vs drawn preview | Drawn from the real Campus screen with app tokens and Igwee's own icon paths (24 grid, 2px, round caps) | The existing screenshots carry fixture banners; a drawn preview is sharp at any DPR, adds zero image bytes, and cannot drift from the icon set. |
| Hero layout | 720px single column vs two columns from 900px | Single column on phones, copy + phone side by side from 900px; 2×2 feature cards from 720px | Keeps the install button above the fold on a 390×844 phone with a fixed glass dock for thumb reach, and uses the desktop width without long lines. |
| Glass | Full liquid-glass refraction vs app glass recipe | Sticky dock uses the app's `--glass-bar` fill, 22px blur, 1.4 saturation, inner rim and shadow, with opaque fallbacks | The landing has no fixed ambient layer to warp, and a slow Android phone benefits from one blur surface. It matches the app's bars, not Apple's full refraction engine. |
| Icons | Lucide CDN vs inline SVG | Inline SVG symbols copied from `src/components/system/icons` (`megaphone`, `message`, `calendar`, `repeat`, `check`, `chevron-right`, `bell`, `radio`, `graduation`); `download` and `compass` drawn on the same grid | No CDN and no icon package on the page; one stroke weight and caps. No emoji, no SF Symbols. |

Screenshots: `docs/design/shots/landing/` at 390×844, 768 and 1280, light and
dark, plus 195px (200% zoom) and 320px checks.

## Piece 24 — Refined parity corrections (agreed direction)

Refined is the base for every screen. These overrules were agreed by Igwee.
Only the sign-in overflow fix and the policy-sheet rebuild are built in this
PR; the rest are recorded here for the following PRs.

### Built in this PR

| Area | Refined / old choice | Overrule | Reason |
| --- | --- | --- | --- |
| Sign-in width | A vertical `overflow-y-auto` form, a `-mx-1` Turnstile wrapper, fixed 82px inset labels and a 400ms shake | The form is a clip container (`gx-auth-scroll`); the Turnstile wrapper has no negative margin; inset labels grow with the text; the shake stays inside the form padding | At 320/390 the page was not wider at rest, but the failed-sign-in shake widened the form by 7px and the Turnstile wrapper by 8px, and the fixed label spilled into the input at larger text. Refined has no Turnstile or Android font scaling, so this is an app fix. |
| Terms and Privacy | No sheets in Refined; the app had 8 and 6 dense paragraphs | 3 plain bullets, short titled sections, then the exact legal wording under a native `Read the full text` expander; sheet corners follow the app's 38px sheet radius | A student should understand the document in under a minute; the full legal text stays verbatim, and the expander keeps every clause reachable without a wall of text. |

### Kept app choices (overrule Refined)

| Area | Kept | Reason |
| --- | --- | --- |
| Delete account | Typed DELETE confirmation | A single alert makes an irreversible deletion too easy to trigger by mistake. |
| Account security | Real two-step verification | Refined has a Face ID stub; real 2FA protects the account on every device. |
| Touch targets | 44px minimum for all controls | Refined uses 32px grade segments, 32px unit steppers and 40px icon buttons, which are too small for a phone. |
| Toasts | Bottom tray above the tab bar, up to three, with a close button | A top pill at 54px sits under the status bar and covers the page title; the bottom tray stays reachable and dismissible. |
| Liquid Glass setting | Bounded setting, not a 0–100 slider | A free-range slider lets a student make text unreadable, which contradicts Refined's own contrast note. |
| Quiet hours | Editable start and end times | A fixed 10 pm–6 am window fails students with different schedules and during Ramadan. |
| Search | Real recent searches, no fake Trending | Refined's “Trending on campus” is seeded demo data and turns search into a popularity board. |

### Other agreed overrules

| Area | Overrule | Reason |
| --- | --- | --- |
| Calendar | Week strip plus agenda by default, using the app's existing shared calendar and timetable data. This overrules the earlier month-grid decision kept from Original B. | On a phone a month of mostly empty cells buries the agenda; Apple Calendar leads with the agenda and keeps the month grid behind a toggle. |
| Market, Rides, Listing | Keep behind `LAUNCH_SCOPE`; remove the Market and Rides segments from Explore until they ship. | No student should see a door that opens on nothing. |
| Create sheet | Cut back to Refined's 10 tiles in 3 groups; no hint lines. Sell, Rides and Class radar stay behind their launch flags; the staff tile shows only to staff. | A shorter sheet is easier to scan, and options that are not live should not be advertised. |
| Copy | Adopt the honest Refined lines, including “Moderators can still see who wrote it.” Reject “1,204 students online”, “Location verified · within 40 m”, “Changes every 30 seconds”, the prototype tip and any fixed “2 new posts”. | We must not claim data we do not have. |
| Real-data exceptions | Whisper categories, Live Radar, Q&A and Gist stay. Extra Profile rows stay only where they open a real screen; delete the rest. | These carry real data or a real destination; the rest is decoration. |

### Sign-in measurement

At rest the sign-in form was never wider than the phone: 280/280 at 320 and
350/350 at 390. There was no 100vw or fixed-width child in the form. Three
real causes were found: the invalid-credentials shake (`translateX(±7px)`) made
the scrolling form 7px wider for 400ms (287/280 at 320, 355/350 at 390); the
Turnstile slot had `-mx-1`, 8px wider than the form on forgot-password; and the
fixed 82px inset label spilled into the input at larger text (87px at 1.3x,
133px at 2x for Password). The turnstile check does not run on login
(`serverVerifiedScopes` excludes it) and no fixed or 100vw child was found.

The fix is form-scoped, not a body overflow change: a 7px inner gutter with a
-7px margin absorbs the shake so the form stays its own width and content does
not move; Turnstile wrappers are width-bounded; inset labels grow with text
(`min-width` keeps the default, `max-width: 60%` caps it). At 320 and 390 in
Chromium mobile emulation with an Android WebView user agent, the form never
widened during the error shake, the document and body never exceeded the
viewport, labels fit at 150% and 200% text, and the Turnstile slot stayed
inside the form. Real Android WebView and device font scaling were not run
here.

Screenshots: `docs/design/shots/piece24/` at 320 and 390 in light and dark
(sign-in, Terms and Privacy summary and expanded, plus 200% text and the
Turnstile forgot-password check).

## Piece 25 — Welcome order, toast placement and false-claim copy

### Welcome and returning students

| Area | Decision | Reason |
| --- | --- | --- |
| Welcome hero | Remove Refined's sample notice, chat and timetable cards and its "1,204 students online" pill. Show the brand mark and four real feature labels: Class chats, Campus notices, Course materials, Timetable. | The cards invented a student name, a course move, clock times and a student count. A new student should read only facts that stay true before anyone signs in. |
| Welcome order | Lead with "For GSU students and staff." and two honest lines about chats, notices, materials, past questions and timetable. Primary button: "Continue with matric number". Quieter second button: "Staff or lecturer sign in". Quiet links: "Create account" and "Sign in with email". | This keeps Refined's community-first order and its primary action, while keeping every other real entry path visible. The sign-in screen itself is unchanged from Piece 24. |
| Returning students | Any real signed-in session stores `gsu_returning=1`. On the next signed-out mount, Welcome opens on sign-in directly, unless an invite, reset or notice overrides it. The back button still goes to Welcome. | Refined's order would make a returning student tap through a marketing block on every sign-out. First-run students and the staff path still see Welcome. |
| Welcome at 200% | The heading is 32px on phones so "students" fits at 320px without splitting a word. Feature tiles become one column at `xl` and `ax1`–`ax5`. | At 2× text the two-column tiles caused 11–46px of sideways scroll inside the Welcome scroller. |

At 320px normal text, all four action paths are on screen and only the policy
footer scrolls. At 390px and 768px the whole Welcome screen fits. At 200% the
screen scrolls vertically with no horizontal overflow (`scrollWidth` equals
`clientWidth` at all three widths).

### Toast placement: settled

Toasts stay in the bottom tray above the floating dock and safe area, never at
the top, one at a time, and the same event uses the same words everywhere it
fires. This settles the placement question for good. Refined's top pill would
sit under the status bar and cover the title, while the bottom tray is reachable
with one hand and clears the dock.

- `ToastProvider` now replaces the visible toast and its timer, so two messages
  never stack. This supersedes Piece 24's "up to three".
- The tray uses the shared `--gx-dock-clear` token, so it keeps the dock's 20px
  gap and the home indicator. Measured on Profile at 390×844: toast bottom 736,
  dock top 756, 20px gap in both themes.
- Settings, Profile, Post and Confessions now use the shared toast instead of
  local top or floating pills. Success uses the success tone and errors use the
  danger tone. The inline Confessions Undo banner stays because Undo is an action
  and a toast must not carry an action the student has to catch before it leaves.
- Copy link now says "Link copied" in both the share sheet and the post menu.
  Save, remove, reshare and share fallbacks already used one wording in both
  places.

### False-claim copy removed

| Screen / file | Before | After | Why |
| --- | --- | --- | --- |
| Welcome | Invented notice, chat and timetable cards with names, times and counts | Four feature labels only | No fake data before sign-in |
| Connect card back | "Scan to connect." over a decorative mark; "Back · Scan mark" | "Share to connect." and "Back · Member mark" | No scanner exists; the real Share card action does. The locked invariant in `docs/product-invariants.md` is updated to match. The verified line now shows only while the account is approved. |
| Staff verification | "verified colleague", "verified staff member", "Choose verified staff" | "approved colleague", "approved staff member", "Choose approved staff" | Staff are approved through the real review, vouch or email flow; the app does not identity-verify them as a separate status. |
| Class room notice, contact picker and market empty state | "verified members", "verified contacts", "verified GSU students" | "approved members", "approved contacts", "GSU students" | Match the real approval state and avoid an unearned label. |
| Settings sign-out and NDPA copy | "verified email", "verified deletion request" | "email", "deletion request" | Sign-in accepts any account email, and the deletion flow asks for its own confirmation. |

Kept because real data backs the word: Online and Last seen from real presence
and `last_seen`, Verified member badges from `status === 'approved'`, recovery
email `Verified` from the server RPC, "Poll is live" for an open 72-hour poll,
and Live radar for real staff broadcasts.

Screenshots: `docs/design/shots/piece25/` — Welcome first-run at 320, 390 and
768 in light and dark, normal text and 200% text (200% has top and bottom
scroller shots), returning-user and staff-path sign-in at 390 light and 320
dark, and the real "Link copied" toast on Profile at 390 in light and dark.


## Piece 26 — Batch 3: Chats root, Campus hero, Pulse top

Refined was the base for the three tab roots that still differed most. Each
choice below was judged on its own with "what would Apple do"; where a
prototype was weak, the difference is recorded as an overrule.

### Chats root

| Area | Decision | Reason |
| --- | --- | --- |
| Header and search | Kept the Refined header (`Chats`, unread count or "You're all caught up", compose/bell/avatar capsule). Search uses the Refined copy "Search chats, people, notices" and opens global Search. Search now returns a real Chats group (saved chats, DM peer name, last message) before People, Notices, Posts and Library. | The old line promised three things but chats were missing from the result set. The field now returns what its label says. Search stays a button, not an inline field, so the root keeps the Refined layout. |
| Rail | Pinned and class chats appear in a compact Refined-style rail: up to 4 items, 76px tiles, 64px avatar/tile, unread badge, label with the level prefix stripped ("Environmental Management", not "200L Environmental Management"). The full list below still includes those same rooms and pinned chats. | **Overrule:** Refined treats the rail as the only home for pinned items. Removing them from the list would remove swipe Mute/Archive/Delete and long-press options for pinned rooms, which are shipped behaviour. The rail is a shortcut; the complete list keeps every action. A compact rail also shows more than the old 104px tiles without hiding labels. |
| List rows | Kept unread counts, muted grey badges and muted count exclusion, 99+ cap, pin/radar dots, swipe colours, long-press options and the 44px options button. Long names wrap at 200% text; above the large-text breakpoint the time moves below the title so a name gets the full line. | No behaviour or colour changed. At 200% the scaled time left only a few letters for the title, so the title takes the line and the time follows it. |
| Empty state | "No chats yet" / "Join your class room or message a classmate to get started." / "Start a chat" (opens the New chat sheet). | Follows Refined and replaces the old "Your class room is being set up" line, which described a setup step the student cannot see. Filter-empty uses Refined's short pair ("All caught up / No unread messages. Enjoy the quiet." or "Nothing here / No chats match this filter.") with "Show all chats". |
| Gesture helper | **Overruled Refined:** removed the permanent footer line "Swipe a chat for Mute, Archive, Delete · long-press for more". The row options button remains visible on keyboard focus and hover, and swipe plus long-press still work. | A permanent instruction under every list is small print that never goes away. Apple teaches a gesture once or makes the same action available from an explicit control, which the 44px options button already is. |

### Campus hero

| Area | Decision | Reason |
| --- | --- | --- |
| Heading rhythm | 32px bold course code, 15px class · venue line, 13px lecturer line, clear spacing steps. The status pill sits top-left with the real start time top-right; both wrap above the large-text breakpoint. The header department/level line is now a wrapping pair (department, muted level) instead of one run-on string. | The old 28px course code did not lead the card. The real status and start time stay in the hero; no demo "ends in 19 min" copy. |
| Community mark | The gold disc now carries the GSU Connect tile — the supplied bubble, cap and gold tassel — instead of a plain gold circle. No stock photo or invented person is used. | Refined asks for a community photo or mark. The app has no real department/class photo source, so the existing brand mark is the honest choice. |
| Quick actions | Kept Timetable, Chat (only when a real matching class room exists) and Check in, all at least 44px. They use a white tint with a 1px inner hairline on the green hero instead of `glass-dark`. | White-on-green glass is Refined's intent; a plain tint is clearer over the gradient, avoids stacking blurred layers, and keeps the bounded glass budget. Check in stays session-local with its existing honesty copy. |
| Free day, loading, error, staff | Kept the real free-day card, loading skeleton, error card and staff view. No department or faculty page was invented; the existing class room, calls list and notices entry points are unchanged. The free-day status pill clears the gold disc at 320px. | These are real data states. A department/faculty drill-down does not exist in the app, so adding one would be a dead end or fake screen. |

### Pulse top

| Area | Decision | Reason |
| --- | --- | --- |
| Live Radar | Kept the app's real Live Radar banner only when a chat has a staff radar update; bordered radius tightened to 18px, icon 36px, text 14px. **Overruled Refined:** did not copy its fixed "ENV 203 · Practical 3 is on Thursday" alert glass pill. | Refined's pill is planted demo content. The app already has a real radar backed by class-rep/staff broadcasts, with no invented online count. |
| Moments and segments | "Your moment" is 72px wide; the segmented control keeps For you / My dept / Whispers at 44px. At 200% text the segment strip scrolls sideways instead of clipping the third label; keyboard focus still scrolls the active tab into view. | Matches Refined's 72px item. Three 2x labels cannot fit a phone width, so a scrollable strip keeps every label reachable with no page overflow. |
| Composer | Whispers prompt is "Say something anonymously…" and the submit pill always says "Post". The composer text uses `break-words` so a long word at 200% cannot run under the Post button. | Refined names the anonymous room in the prompt and uses one submit verb. The word break prevents overlap on narrow phones at 200%. |
| First card spacing and cards | `renderFeedSlot(-1)` no longer adds a second top gap: the first official notice sits 12px under the composer via the parent `space-y-3` only. Official notice radius is 24px; its author/action row wraps so the button drops below the author at 200%. Empty state uses the 24px hairline card instead of a 28px shadow card. | The old slot wrapper added 24px between composer and first card; Refined uses the normal feed rhythm. The wrap fixes the author being covered by "Read in Campus" at 200%. |
| Loading and error | Added real shell hydration/error state for confessions: a skeleton card while the first confessions load fails/succeeds, and a "Could not load Pulse" card with Try again on a confessions error. The feed no longer shows "Campus is quiet" while loading or after a failed load. | This was a real defect found in the state check: a failed confessions request rendered the empty state as if campus had no posts, and the shell error could be cleared by another table's refresh. The new state is separate from the generic workspace banner. |
| Real sections | Kept feed, named Gist posts, Whispers/confessions, and Live Radar where they belong. **Overruled the brief's Q&A section:** the app has no Q&A feed or model; "Ask the class" only exists as a Create sheet door to the class room. No Q&A cards, Trending strip, online counts or fixed "new posts" number were invented. | A feed with no backing data would be a demo. The real entry point stays where it is. |

### Checks and screenshots

- No horizontal overflow (`scrollWidth <= innerWidth`) at 320, 390 and 768 in
  light and dark, and at 200% text (`--ts: 2`, `data-text-scale="ax4"`) on all
  three roots.
- Dock: the main column keeps its `--gx-dock-clear` / 108px bottom pad on the
  shell roots. The Pulse "Link copied" toast sits at bottom 736 above the dock
  at 390×844 in light and dark (the dock top is 756, a 20px gap). Campus and
  Chats were checked at the bottom of their lists; content clears the dock.
- Screenshots inspected in `docs/design/shots/piece26/`:
  - Chats: default 320/390/768 light and dark, default and long-name 200%,
    empty 320/390 light and dark, loading, error light/dark, one chat, many
    long names 320/390 light and dark, no-last-message, muted + unread, bottom
    dock, and Chat search results.
  - Campus: default 320/390/768 light and dark, 200% at 320/390 (fixture),
    no class room, several class rooms, staff light/dark, loading, error
    light/dark, empty 320/390, shell header 320/390/768, shell 200% at 320/390,
    and bottom dock.
  - Pulse: default 320/390/768 light and dark, 200% at 320/390, empty
    light/dark/200%, one post, long text at 320/390 and 200%, Whispers shell,
    shell loading, shell error light/dark, and the light/dark toast over the
    dock.
- Component fixture pages render with the DejaVu fallback font in this VM
  because the fixture's `Instrument Sans` face fails to load outside the shell
  HTML; shell screenshots use the real Instrument Sans. No layout overflow
  occurred with either font.
- Known failing browser tests reproduced with the same names on `origin/main`
  (`a2119f0`): `receipt-load error is not mislabeled unread, and status retry
  recovers` (the source has no "Retry acknowledgement status" button), the
  prototype-core-parity rail-width assertion, and the prototype-messaging
  anchored-menu/thread-header assertions. They are not addressed in this
  batch.
