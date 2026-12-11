# Strict prototype parity — corrective work

**Status: Batch 1 in progress. No batch is accepted as complete.**

The target is the supplied executable prototype, screen for screen, action for
action, state for state and literal static wording. Previous green regression
checks and the merged implementation did **not** establish that target.

## Current consolidated review

Run `npm run review:batch1` and open port **4175** for the side-by-side
Original A / actual app workspace. It includes the 42 Batch 1 destinations,
light/dark, large text, viewport and synthetic data-state controls. It does not
connect to production. See [closeout](batch1/closeout.md) for checks and remaining
merge/release gates. Visual and capability discrepancies remain explicit; this
is not a claim that all 42 states have been accepted.

## Three delivery batches

1. Full reference inventory; Pulse/Chats/Campus/Explore roots; messaging and
   shared entry/navigation interactions.
2. Content and campus flows, including posts, moments, notices, study tools,
   timetable/calendar/library and the prototype's Market/Rides scenarios.
3. Accounts, profiles, Settings, authentication/account states; whole-app
   comparison and closure of outstanding discrepancies from **all** batches.

These are work groupings, not a completeness formula. A row stays open until its
actual visual, wording, navigation, action and state evidence supports closure.

## Reproducible reference

- `tests/reference/original-a.html`: exact preserved executable supplied source.
- `scripts/audit-prototype.mjs`: read-only atlas/variant inventory. Run with
  `CHROMIUM_PATH=/path/to/chromium node scripts/audit-prototype.mjs`.
- `reference-inventory.json`: source SHA-256; complete registered screen, sheet,
  action, menu, live-input and authentication-renderer names; rendered text and
  control attributes for 71 atlas destinations plus 24 root variants.
- `reference-controls.csv`: 5,383 **occurrences**, not 5,383 distinct actions or
  successful tap tests. Underlying rendered content can occur under an overlay.
- `state-closure-ledger.csv`: 95 reference states, initial batch allocation and
  explicitly open/partial implementation status. No row is marked accepted.

The registry contains 31 screen renderers, 14 sheets, 104 actions, four menus,
six live-input handlers and ten gate renderers. The atlas is not the complete
reachable state graph: parameterized actions, role differences, authored content,
validation, pending/failure/retry and Back/re-entry create further scenarios.
The registered names and captured controls are the starting point for that graph,
not a claim that it has already been exhausted.

## Browser evidence

`CHROMIUM_PATH=/path/to/chromium node scripts/capture-prototype-core.mjs`
produces reference/production pairs in `qa-tour/reference/parity-batch1/` (override
with `PARITY_CAPTURE_DIR`). Both use a 393×852 CSS viewport. Only the reference's
simulated OS chrome/frame is removed. No production CSS is patched for capture.
Actual production components and shell run against local synthetic HTTP; external
requests are blocked. The current fixtures do **not** fully match the reference
content. Consequently these screenshots must not be passed off as pixel parity.

Working evidence: `qa-tour/reference/parity-batch1-before/` (four roots in light
and dark), `qa-tour/reference/parity-batch1-after/` (those roots plus class thread,
chat info and New chat, in light and dark). Browser binaries, caches and generated
image evidence are not added to Git. The preserved source and scripts recreate it.

See [Batch 1 implementation record](batch1/implementation-record.md) for actual
changes and the still-open discrepancy list.

### Source-derived messaging comparisons

`CHROMIUM_PATH=/path/to/chromium node scripts/capture-prototype-messaging.mjs`
produces **72 PNGs** in `qa-tour/reference/parity-messaging/`: eighteen destinations ×
two themes × reference/app. People, rooms and message text are now drawn from
the executable reference rather than unrelated fixtures. The manifest records
remaining differences in member totals, unread/presence, simulated typing/read
receipts, self/saved messages and synthetic file bytes. No production styles
are changed by the capture. Message-menu evidence now right-clicks the **same
incoming message in both implementations**; the atlas shortcut used the outgoing
bubble as an anchor for an incoming-message menu and was not an equivalent tap.

These comparisons revealed and drove additional actual application fixes, but
also show substantial open gaps, including remaining Chat info controls/copy and
sheet/menu/material details. Info now follows a pushed-page route, and New chat
preserves the supplied approved-directory order. They are evidence of progress, not acceptance.


### Messaging safety and Info destinations

The current continuation adds explicit conversation/person reporting, centered
Block/Leave confirmations, a server-checked custom-group departure, managed-room
Mute instead, and the actual Saved/Privacy pushes with retained Info navigation.
See [chat safety implementation and rollout](batch1/chat-safety-rollout.md).
The report/leave migration is **unapplied**: an older server shows an explicit
unavailable state, not pretend success. No production writes or release were made.
The 72-image evidence set includes the new actions and destinations, with actual
reference taps (including their scroll movement), not only direct route injection.
These states remain partial in the ledger.

## Search / Explore continuation evidence

See [Search, Explore and Filters evidence](batch1/search-explore-evidence.md).
`capture-prototype-discovery.mjs` produces **18 pairs / 36 PNGs** using the actual
signed-in shell and source-derived synthetic records, plus measured result-row
bounds. Direct review drove compact Search typography/spacing and removal of the
non-source suggestions/highlights substitutes. Trending data, visual/material,
Filter density/faculty coverage, buddy/presence and launch-scope differences remain
explicitly open. No Search/Explore/Filters ledger row is accepted as complete.

## Pulse / Campus continuation evidence

See [Pulse, Moments and Campus evidence](batch1/pulse-campus-evidence.md).
`capture-prototype-roots.mjs` captures sixteen paired light/dark destinations
across those roots using source-derived local HTTP and the actual signed-in
shell. For you mixed composition, separate composer-profile navigation, story
avatars/ring geometry, literal empty copy and Today → Timetable are corrected.
The source's internally inconsistent 09:41 class status is explicitly recorded;
production scheduling is not falsified to reproduce it. Session-local check-in
is account-isolated and cannot claim official attendance. No root is accepted.


## New group pushed-flow continuation

See [New group evidence](batch1/new-group-evidence.md). List, New chat and Create
now enter a genuine Chats-owned New group push, with the Admin sheet retained.
Private creation uses actual pending invitations and preserves drafts/selected
identities through Back, errors and partial-write retry. It never simulates
immediate membership or sends the prototype's fabricated welcome message.
`capture-prototype-new-group.mjs` generates **8 pairs / 16 PNGs**, four states
in light/dark, using the unchanged source and source-derived local identities.
Search/order, capability/copy, avatar/material/spacing and motion differences
remain explicit. a-19 is partial; Batch 1 is not accepted.


## Attachment continuation evidence

See [Attachment evidence](batch1/attachments-evidence.md). The six source tiles
are restored, with real Event sharing separate rather than replacing Location.
Location and DM-Poll limitations are explicit, not fake successful sends. Real
photo/document previews and poll/event/contact flows now share dialog focus,
Back and error ownership; late accepted sends cannot dismiss newer drafts.
New contact messages omit ID numbers. `capture-prototype-attachments.mjs`
produces **4 pairs / 8 PNGs** for group/direct grids in light/dark. Native camera
permission/capture, live location, exact appearance and other outstanding
capability/state comparisons are not certified. a-20 and Batch 1 remain partial.


## Conversation-list action continuation

See [Conversation-list evidence](batch1/conversation-list-evidence.md). The
source-ordered floating menu now has real Pin/read-unread/Mute/Archive/Delete
semantics. Read no longer navigates, rejected writes do not record successful
receipts, and Delete is a separately confirmed device-local list hide rather
than Archive. Local unread reminders, account-scoped storage, failed persistence,
Back/focus and duplicate-write behavior have bounded tests. The source's mock
eight-hour mute and device-history erasure are not fabricated.
`capture-prototype-list-actions.mjs` produces **4 pairs / 8 PNGs** for menus and
Delete confirmation in light/dark. Exact visuals, native/realtime/multidevice
coverage and all remaining state closure are still open; a-02 remains partial.


## Notifications continuation

See [Notifications evidence](batch1/notifications-evidence.md). The source's
All/Mentions/Notices segmentation and date groups replace the extra chips and
permission card; message/post activity is honestly distinguished from tagged
mention detection. Read writes reconcile server results without swallowing new
arrivals or late-account callbacks, and notification-opened chat Back returns
to the inbox. `capture-prototype-notifications.mjs` records **6 pairs / 12 PNGs**
for All/Mentions/empty in light/dark. Generic system icons, geometry/material,
older-page retrieval and actual native push/realtime/multidevice behavior still
need closure. a-10 and Batch 1 remain partial, not accepted.
