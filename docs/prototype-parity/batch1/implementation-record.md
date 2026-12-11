# Batch 1 — implementation and comparison record

**In progress, not a parity sign-off.** See [consolidated closeout](closeout.md) for the latest sweep and live-review instructions. This record replaces neither the complete
screen/action inventory nor the final whole-app comparison.

## Implemented corrections in the real app

| Area | Previously observed mismatch | Correction |
|---|---|---|
| Shared header | 60px nav row, 16px title gutter | 44px available-web nav row and 20px title gutter; reference subtitle/eyebrow line height |
| Hidden recovery nudge | Empty wrapper kept 12px padding even when the nudge returned null | Empty slot collapses without disabling the security/recovery prompt |
| Font resolution | Self-hosted alternative took precedence over the platform face used by the prototype | Platform sans/serif precedence restored; offline self-hosted fallbacks retained |
| Floating tabs/Create | Wrong right inset and bottom position, wrong minimized dimensions | Reference 14px left / 86px right / 22px bottom; 66px expanded, 52px minimized at 30px bottom |
| Segmented control | 50px painted material, 14px radius/11px thumb | 36px visual material, 12px radius/10px thumb; actual buttons remain 44px |
| Chats search | “Search chats, people, notices” | “Search chats and people” |
| Class shortcut | 96px tile, 68px monogram squircle, “All levels” secondary label | 92px tile, 52px circular room icon, “Class room” label for cohort |
| Join class | Invented dashed border | Solid reference outline |
| Pinned chats | Pinned class disappeared from conversation list | Pinned conversations also remain in the list, as in `R.chats` |
| Conversation rows | Permanent extra options column squeezed previews; inline role badge not in `chatRow` | Full-width preview restored; keyboard-focus/long-press options remain accessible. Archived extension retains its explicit action button |
| New chat | Different search and New group helper wording | Literal reference “Search classmates and staff” and “Create a community for a faculty, department or set” |
| Message composer | Invented DM “Reply to …” placeholder; long room placeholder inflated empty textarea | Reference `Message <conversation>` pattern; empty field stays 44px, authored text still grows |
| Message feed | Extra top/bottom padding | Reference 8px top / 12px horizontal feed inset |
| Explore | Rewritten subtitle/search text | Literal “Find a coursemate, study buddy or lecturer” and “Name, department or course code” |
| Buddy cards | 152px cards and secondary-tint Message action | 140px cards, filled green 32px visual pill within a 44px actual target; reference tag styling/“Same department” |
| Directory | Bold undersized name, oversized avatar, grey action disc | 17px regular directory name, 44px avatar, unfilled message icon; narrow layout remains a single row |
| Pulse | Different apostrophe in composer trigger | Literal `What's happening on campus?` |
| Campus | Assistant had reversed hero hierarchy despite actual reference | Large countdown before course name; reference gold-disc size/position and compact context pill |
| Campus chrome | Wrong date order and added visible streak number | Month-before-day date order and outline flame; real dynamic date/streak state retained accessibly |

These corrections do not change SQL, account gates, role authorization, launch
flags or production data. Preserving real content means sample names, message
counts and dates are not hardcoded into the shipped app.

## Still open — do not count as accepted substitutions

| Area | Remaining discrepancy / next work |
|---|---|
| Matched data | Source-derived fixtures and the hash-checked review corpus now cover roots, messaging, discovery and notifications. Schema transforms, presence, sampled media and unsupported capabilities are still not exact equivalence; the preview is comparison evidence, not a pixel certificate. |
| Shared chrome | Capsule child geometry, blur/edge/highlight, compact-title behavior and full motion still require direct frame/state comparison. Root field/chip visual sizes also differ from the smaller reference materials; preserve accessible targets while closing painted geometry. |
| Pulse root scenarios | Populated feed inserts, moment rings/order, Whispers/My dept composition, loading/empty/error/offline and per-tab restoration need evidence against equivalent reference state. |
| Chats navigation | Root Search and New chat → Find people now open global Search with owning-tab Back. The separate local conversation filter remains; broader search capability/limit differences are explicit. |
| Room/channel model | Prototype has separate class, official, group, direct and self/saved presentations. Existing general/department/custom/DM inference and rail membership are not yet a complete equivalent. Do not infer authorization or invent an official channel by matching its display name. |
| Chat state/actions | Source-ordered floating menu and distinct Delete confirmation/list hiding are implemented and tested. Manual unread and Delete are scoped local state, not server unread/history erasure; mute is untimed. See conversation-list-evidence.md for remaining capability and visual gaps. |
| Message menu | Anchored focus-managed message context/reaction menu, Message info and local delete confirmation are implemented. Remaining material/geometry/motion and multidevice/native evidence are open; ownership and real server authorization stay enforced. |
| Threads | Header iconography/subtitle, sender avatars, incoming/sent materials, pinned notice, delivery/read/queued status, attachments, typing, grouping and transitions remain open. Real send/retry/edit/draft/security behavior must survive changes. |
| Chat info | Production now has an Info overview but title wrapping, avatar material, control order, media rail, metadata/labels/member rows and navigation remain different. Empty real media cannot be replaced by invented files. |
| New group | Now a real Chats-owned push from list/New chat/Create, retaining Admin sheet and actual invitation/draft/error semantics. Source-derived pairs and retry checks exist; directory search/order, invitation copy/capability, avatar/material/spacing and motion remain unresolved. See `new-group-evidence.md`; not accepted. |
| Attachments | Six source tiles restored; Event retained separately. Real pickers/previews and named focus-managed dialogs; visible retry errors and scoped callbacks; new contact payloads omit ID numbers. Location explicitly remains unavailable; native permissions and exact visual/action parity remain open. See `attachments-evidence.md`; not accepted. |
| Explore | Directory metadata/badge layout, presence, sort, filters and profile/DM transitions still need matched-data comparison. Market/Rides launch previews are not prototype scenario parity. |
| Campus | Today/free-day hierarchy, toolkit destinations and populated Up next now have source-derived pairs and tests. Hero/timeline geometry and source clock/status contradiction still need review. Device-only check-in is not server-verified attendance. |
| Profiles/settings/auth | Tracked in Batch 3; not accepted because the reference inventory captured them. |

## Actual conflicts that must remain explicit

- Reference initials use bright gradients with white text. Existing production
  avatar palette was darkened to meet contrast requirements. No silent AA
  regression or claim of exact color parity has been made; resolve with an
  accessible rendering and explicit visual comparison.
- Reference paints some controls at 32–40px. Retain at least 44px hit areas while
  reproducing the smaller visible materials. The segmented track and buddy
  action now follow that distinction; other controls still need it.
- Reference sample replies, read receipts, location verification and attendance
  messages are simulated. Real recipients, server authorization and platform
  permission results must govern the production outcome. These states need
  actual implementations, not fabricated successful toasts.
- Existing Market/Rides/voice and related launch restrictions are unchanged.
  Their difference from the prototype remains open rather than being treated as
  user-approved scope reduction.

## Validation

See `validation.md` for the exact local checks, initial failures, fixes and rerun
results. Tests establish bounded regression behavior only; they do not close the
open comparison rows above. No corrective PR, merge, manual deployment or
production data mutation has been performed.

## Messaging refresh and direct geometry correction

Implemented on the same working branch; no push/merge/deployment:

- Floating message actions are rendered through a focus-trapped portal, anchored
  to the actual bubble, clamped to the visible viewport, and dismissible by
  Escape/Back. Reply, Copy, Star/Unstar, Forward, Message info and Delete follow
  the source order. Existing authorized Pin/Edit/Report/Delete-for-everyone
  actions are retained, not silently removed to make a screenshot match.
- Reactions follow the source order and invoke the existing server RPC.
- Message info uses actual creation/read-receipt data. It explicitly states that
  the service does not supply a separate delivery timestamp. The prototype's
  hardcoded receipt times are not substituted for real confirmations.
- Delete opens the source's Delete-for-me confirmation. Hiding is device-local,
  isolated by account and room, persistent on reload where storage works, and
  does not mutate the server message or discard an unsent draft. Storage failure
  is described as session-only. Server-authorized deletion remains separate.
- Root Chats Search and New chat → Find people open existing global Search;
  Back returns to Chats without resetting its Unread filter. The explicit
  empty-result directory fallback remains available.
- Official display derives from retained server `group_type`, not a room name.
  A custom room named Science Faculty cannot acquire official styling/privilege
  through that name. Numeric legacy cohort snapshots remain readable.
- Conversation header is 44px (safe area additional), and the prototype's
  trailing info avatar is present. Incoming messages no longer have a leading
  avatar gutter; sender profiles remain reachable through authorized members.
  Removed the additional class-room privacy note from the transcript.
- Bubbles use a 12px transcript gutter and max 78% width. Global prose
  `text-wrap: pretty` is disabled **only within message paragraphs** to reproduce
  the source's ordinary wrapping. Timestamp clock is two-digit twelve-hour.
- File messages now use a real full-row download tile with source-like sizing,
  filename truncation and caption type. Supported file previews remain available.
- Reaction capsules now attach to the bubble's trailing lower edge; targets stay
  at least 44px. Composer uses 17px text, 10px side gutters and 24px bottom inset.
- New chat uses 44px avatars, 17px ordinary-weight names, department-only
  subtitles and source-like inset row separators; redundant chat icons removed.

### Direct comparison findings before the Info-page continuation (historical)

The paired class transcript now starts at x≈12/y≈94 rather than x≈62/y≈170;
its last bubble is near y≈601 rather than y≈709. This is not a pixel certificate.
Remaining differences observed directly:

1. Conversation header still includes an explicit options control so reporting,
   blocking and other existing controls remain discoverable. It narrows the
   title compared with the reference's single trailing avatar. Do not remove
   controls without an accessible equivalent and tap-path comparison.
2. Chat info is substantially different: actual app drawer/page presentation
   suppresses the shell tab bar, while the prototype pushes a screen with that
   bar; hero alignment, media rail, quick action order and member list differ.
3. New chat's suggestion ordering is a real department/name sort versus the
   source's hardcoded six-person array; sheet/header/row heights and role badges
   still need comparison closure. Do not hardcode source names in production.
4. Menu row extensions, material strength and reaction-bar width still differ.
   The source's 38px reaction targets conflict with the 44px minimum. Preserve
   reporting/moderation and accessibility rather than hiding the discrepancy.
5. Last-seen/typing/read and membership/media totals must remain actual service
   state. Captures do not fabricate the source's simulated typing or fake reads.
6. Bright source avatar/bubble colors versus contrast-preserving colors, sender
   colors and privacy wording remain unresolved visual/copy differences.
7. Sandbox fonts lack several emoji glyphs in **both** source and application.
   Native keyboards, touch/camera/share/push, live auth/storage/realtime and
   multi-device delivery are not certified by these local tests.

Batch 1 remains open; all ledger rows remain open or partial.

## Info-page continuation

The prior numbered findings above are a historical snapshot. The drawer/page
and suggestion-order findings have now been addressed in application code;
none of the affected states is marked fully accepted.

### Implemented

- Main-shell Chat info is now an in-tree pushed **page**, not a portaled modal.
  Its accessible region is `Chat info`; the title is `Info`. The thread and
  desktop list underneath are inert while it is open. The primary tab bar and
  Create control stay available. Switching tabs retains Info and the thread
  draft, without trapping focus or locking another tab's scroll.
- Group, class, official **and direct** conversations use this page. Direct
  Info includes the source's Mute / Search / Profile sequence, with the real
  member profile and its block/safety controls still available. The standalone
  ChatsView embedding retains its legacy dialog fallback where there is no
  owning shell callback.
- Header is 44px, hero starts at the source's leading gutter, title/subtitle
  spacing is closer, and Mute precedes Search. Info Search pushes the existing
  global Search while retaining Info for Back; it no longer silently substitutes
  the thread's local keyword filter. That filter remains in conversation options.
- Media overview shows actual 84px photo tiles, or actual document/link/voice
  entry tiles, with actual loaded counts. It does **not** fill a twelve-item
  source sample rail with fabricated media. Empty and error states are retained.
- The overview's source sequence is Starred messages / Notifications /
  Encryption & privacy, then members. Existing Conversation settings controls
  are retained below members instead of adding another row before that list.
  Privacy detail explicitly says the chat is not end-to-end encrypted; changing
  the topic label is not used to imply encryption that is not implemented.
- Members preserve supplied order, with the current account last, rather than
  sorting online/admin/name-first. Visual avatars are 34px inside >=44px profile
  controls; metadata uses role and department. Existing authorized profile and
  direct-message actions, loading/failure/Retry and member search remain.
- Nested profile/lightbox/starred layers pop before Info on Android Back. Info
  then returns to the retained thread, and the next Back returns to Chats.
- Regression exposed a real fallback bug: `closeOpenChat()` could click a
  retained thread's hidden Back button while global Search was visible. It now
  refuses hidden/inert/resting-stage or unrendered controls. ChatsView's native
  Back handler is also disabled when it is not the active view, and the Info
  keyboard handler does not intercept Search's Escape.
- New chat now shows six suggestions in supplied approved-directory order,
  without a fabricated department/name priority. Search still reaches more
  approved people; no source sample names are hardcoded. Compact role chips
  match `Dept Admin` wording/7px shape where applicable, retaining the accessible
  ink-on-soft role palette.

### Evidence and unresolved discrepancies

The capture script now covers twelve messaging destinations, including class,
custom-group, direct and official Info pages, in light/dark: **48 PNGs** plus
manifest. Source and app use the same incoming-message context tap.

Open items include desktop/feature-gated thread extensions; group
report/leave scenarios without a truthful complete service path; source versus
actual membership/media/presence/receipt values; privacy copy and settings
destinations; role verification/bright avatar colors versus accessible/server
metadata; member DM shortcuts and residual sheet/menu/material geometry.
The app's existing scoped-room membership fallback is retained, not certified as
a new server membership audit. No fake delivered/read/typing/media state or
backend authorization change was introduced.

No commit, push, merge, production write or deployment in this continuation.

### Final navigation refinements in this continuation

- With voice calling disabled by the existing launch flag, the phone thread
  header now has the source's single trailing Info avatar rather than an extra
  ellipsis. Conversation options remain reachable in Info's additional controls,
  including keyword search and permission-gated radar/moderation. Desktop and
  enabled call controls are not discarded. Their extra presentation remains open.
- Direct Info's three quick actions fit on one ordinary phone row; small/XL
  layouts may wrap to preserve legibility and 44px targets. Custom-group Info
  uses the group glyph rather than substituting room initials.
- A member-DM request started from Info is invalidated on a primary-tab switch,
  so its delayed result cannot replace the retained conversation. A real local
  REST delayed-response scenario covers this along with close-before-response.
- The final affected-suite rerun passes 28/28 TAP checks. See the validation log
  for the separate seven-file 97/97 run, full 71-file unit results and their
  non-exhaustive scope. The complete 27-file browser suite was not rerun after
  this continuation; its prior passing result remains historical.


## Messaging safety and real Info destinations — current continuation

Implemented the missing report/block/leave rows in the overview, using the
source's five report choices and centered confirmation pattern (not a bottom
sheet substitution for alerts). Confirmations preserve focus, Escape/native
Back, retry and pending protection. Mute instead is idempotent. Real Saved and
Privacy destinations replace the starred modal/settings-detail substitutions;
return ownership preserves Info and drafts. Saved Open explicitly reveals the
transcript even when the selected message is in the already-active room.

`supabase/migrations/20261255_chat_safety_actions.sql` is a new, **unapplied**
server implementation. It separates message/member/conversation reports, derives
the DM recipient, enforces approved/access checks and removes only the caller's
custom-group membership. Report constraints reject incompatible cached-client
moderation resolutions. The admin queue hides unsupported message/person actions
for each target. Existing backend functionality is retained; no fake message or
accused group creator is invented to squeeze a group report into the old schema.
Missing RPCs have explicit unavailable states. Block uses the existing profile
path and now requires a returned updated row, rather than treating a zero-row
response as success.

The source-matched capture set expands from twelve to **eighteen destinations**:
**72 PNGs / 36 reference-app pairs** across light/dark. New destinations are
Report, class Leave restriction, custom-group Leave, member Block, Saved and
Privacy. Capture uses the actual source action controls, so the reference's
underlying scroll/minimized-bar state is visible rather than suppressed. Direct
visual review drove smaller report-description text, inset separators, centered
292px alerts, reference button ordering/soft destructive surfaces and ordinary
alert-title wrapping. Remaining native alert 42px versus accessible >=44px targets,
material/role/avatar colors, room totals, extra retained controls and underlying
scroll/header differences remain visible, not signed off.

See `chat-safety-rollout.md` for full service constraints and release prerequisites.
The prior paragraph about there being no backend authorization change described
the earlier Info-only continuation: this one adds the reviewed-local migration
but **does not apply it**. Full privacy/settings parity remains Batch 3. Batch 1
is still incomplete. No commit, push, merge, production write or deploy was made.


## Search, Explore and Filters — subsequent continuation

Global Search now uses the existing debounced approved-name directory RPC with
stale-response/account cancellation, truthful loading/failure/retry, minimal-row
contract handling and no full-profile cache pollution. Loaded matches retain
course metadata and no longer stop after the first five/six hits. Selected
resources open their own real preview; missing data and preview failures expose
recovery without discarding Search. Source placeholder, compact result type,
section spacing and avatar dimensions are corrected. Invented suggestions and
Campus highlights are removed, not relabeled as trending. Real account recents
remain; unsupported trending is explicitly disclosed.

Explore's lecturer filter is literal, and display-only Admins grouping includes
dept admins. Source role labels, Show results wording, ordinary chips, wrapping
faculty choices and footer proportions are improved without shrinking 44px
accessible targets or removing supported levels. Source-derived evidence now
includes 18 light/dark pairs for nine discovery destinations. Direct visual
inspection and remaining deltas are documented in
[search-explore-evidence.md](search-explore-evidence.md). Matching sampled CSC-row
geometry is not a claim of whole-screen pixel parity. Batch 1 remains partial.


## Pulse composition / Moments / Campus — subsequent continuation

Restored the source's mixed For you stream without identifying anonymous
writers or bypassing audience/approval rules. Removed the falsely attributed
calendar-summary card. Composer avatar now opens real Profile independently
of the compose action; Back retains Pulse's segment. Empty segments use literal
quiet copy with Write a post. No caught-up claim while more pages exist, no
unrelated-department notice fallback, and no fabricated RSVP success without a
callback. Story rails use public author avatars rather than video thumbnails,
with source-sized padded rings and story columns. Source serif fallback and
ordinary official-title wrapping replace custom fallback/balanced metrics.

Campus Today has its missing Timetable action, actual free-day copy and
horizontal code/session/24-hour-time hierarchy. Loading/error cannot conclude a
free day. Account-keyed check-in marks replace the shared session key; sign-out
cleans both, and storage failure/success explicitly disclaim official attendance.
These are not a new QR attendance service. The source's hardcoded status marks
an 08:00–10:00 class done at 09:41, so the comparison intentionally records the
real scheduler showing it ongoing instead. No backend behavior is falsified.

Direct source-derived capture and remaining deltas are documented in
[pulse-campus-evidence.md](pulse-campus-evidence.md). Header/material/spacing,
feed insertion, source counters/media, live-state, QR attendance and other
root/action gaps remain open. Earlier table entries are a historical progression,
not current acceptance; later continuation sections supersede their resolved
observations. Batch 1 remains incomplete, without a push/merge/deployment.


## New group pushed-flow continuation

See [New group evidence](new-group-evidence.md) for the source comparison,
implementation boundaries and reproducible validation. The app now uses a real
`new-group` push in the shared shell; the Admin form stays a sheet. Private
creation retains selected identities/drafts, enforces real invitations and
handles owner/invitation partial failures without false success on retry.
Frozen motion snapshots cannot refocus or resurrect cleared drafts.

Final bounded validation: four browser files **66/66 TAP tests**, isolated units
**72/72 files / 591 TAP tests**, lint/build/budget pass (**140.9 KB JS, 30.6 KB CSS**).
Eight paired light/dark New group comparisons are recorded. These tests overlap
historical runs; they are not additive acceptance counts. The source's immediate
membership/welcome simulation is not fabricated in production, and a-19 remains
partial. No push, merge, deploy, migration application or production write.


## Attachment-entry and shared-dialog continuation

See [Attachment evidence](attachments-evidence.md). The picker now retains the
source Photo/Camera/File/Poll/Location/Contact order rather than substituting
Event for Location. Event remains separately available. Location and direct-
chat Poll explain their capability limits without requesting coordinates or
fabricating a message. Five real preview/builder/picker dialogs now use the
shared named/focus-managed sheet, with local errors, offline retry handling and
account/room/dialog-scoped send callbacks. File chooser ownership rejects
results from another room or an expired visit. New shared-contact payloads no
longer redistribute ID numbers; historical payloads are not retroactively fixed.

Final bounded checks: **86/86 browser TAP tests across five files**, **73/73 unit
files / 595 TAP tests**, lint/build/budget pass (**140.9 KB JS; 30.6 KB CSS**).
Four paired attachment-grid captures cover group/direct × light/dark. Exact
visuals, live Location capability, actual native permissions/capture, resumable
uploads and multidevice state remain open. No commit/push/merge/deployment,
SQL change, migration application or production write; a-20 stays partial.


## Conversation-list action continuation

See [Conversation-list evidence](conversation-list-evidence.md). Pin/read-unread/
mute/archive/delete now use the source-ordered floating menu. Mark read no
longer opens a thread and checks write failure/affected rows before recording a
receipt. Manual unread is an honest local reminder. Delete has a centered,
focus-managed confirmation and a separate device-local list-hide state, not an
archive alias or a false promise of message erasure. Both list and rail exclude
the hidden conversation. Account-scoped preferences import legacy archives and
warn on storage failure; synchronous request locking prevents duplicate writes.
Mute does not claim the prototype's unimplemented eight-hour timer.

Final per-file checks: **75 browser TAP tests across four files**, **74/74 unit
files / 599 TAP tests**, lint/build/budget/diff pass (**141.3 KB JS; 30.6 KB CSS**).
The browser total uses a full successful Info rerun after updating its legacy
storage assertion; it is not a claim that the first combined run passed.
Four menu/confirmation source-derived pairs remain partial visual evidence.
Exact appearance and full native/realtime/multidevice/role matrices are open.
No commit/push/merge/deployment, SQL change, migration application or production
write. a-02 and Batch 1 are not accepted.


## Notifications continuation

See [Notifications evidence](notifications-evidence.md). Source three-segment
filter/date-group hierarchy is restored, with an explicit message/post-activity
interpretation of Mentions rather than invented tagged-mention detection. The
extra permission card is removed; existing preprompt/Settings push ownership
and already-granted token sync remain guarded. Rows wrap details and keep
trailing time/unread indicators. Unsupported links and latest-30 limits are
explicit; no title-based guessing of like/approval event icons.

Read/open locks, invalidation of older loads and authoritative post-write
refresh preserve new arrivals and reject late account callbacks. Zero affected
rows do not fabricate read state. Notification-opened chats now return to the
inbox from both visible Back and the shell Android handler; ordinary chat Back
stays unchanged. Filter selection is account-scoped and retained on re-entry.

Final checks: **137/137 browser TAP tests across four files**, **75/75 unit files
/ 602 TAP tests**, lint/build/budget/diff pass (**141.6 KB JS; 30.6 KB CSS**).
Six source-derived pairs cover All/Mentions/empty × light/dark. Icons, material,
geometry, older-page retrieval and complete real destination/native/realtime/
multidevice matrices remain open. No commit/push/merge/deployment, SQL change,
migration application or production write. a-10 and Batch 1 remain partial.

## Consolidated Batch 1 review continuation

- Create now follows the preserved two-column, left-aligned description-card
  structure instead of the obsolete four-up centered grid. The twelve primary
  doors retain source order; Event is an explicitly separate More campus tools
  extension. Real permission locks, deferred Market/Rides, duplicate-pick guard
  and accessible target sizes remain intact.
- Notifications uses the shared measured/keyboard-accessible `GlassSegmented`
  rather than another custom tab implementation. Read/account/navigation logic
  remains covered by its existing browser suite.
- `npm run review:batch1` provides the side-by-side port-4175 workspace. Its
  hash-checked source corpus, 42-state matrix and viewport/theme/data controls
  are local only. API requests remain same-origin and synthetic sessions work
  without third-party cookies in the Arena embed. Preview notifications share
  the root clock and link to the synthetic corpus's actual destinations, not
  unrelated fixture IDs. No shipped authentication/bootstrap path is changed.
- Obsolete Create layout guards and the final-sweep New group dialog selector
  were corrected to assert the new source-aligned layout and pushed region.
  The legacy core capture now selects the pushed Chat info region/Back action.
- Stale initial open-list entries for Search, anchored message actions and
  archive-as-delete were reconciled with implemented evidence, without marking
  capability/visual discrepancies accepted.

See [closeout](closeout.md), [validation](validation.md) and the machine-readable
`acceptance-summary.json` for consolidated checks and release gates. This is a
review package, not a declaration that every visual/action/role/native state is
closed. No commit, push, merge, deployment, migration application or production
write has been performed in this continuation.
