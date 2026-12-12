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

## Known shortfall in this piece

The master rules ask for glass that bends the layer behind it with a painted
duplicate and a warp. This piece keeps the existing blur, rim and highlight
material. A real displacement warp is not in this branch; see the report.

## Icon set

`src/components/system/icons/index.tsx` now holds our own 24px, 2px-stroke
registry for the Chats chrome (back, search, bell, plus, send, mic, camera, pin,
star, reply, ticks, message, people, graduation). Chats imports those from the
system, not from an icon package. The rest of the app still uses the existing
package until each piece adopts the registry.
