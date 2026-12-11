# Attachments — source grid, real pickers and scoped submission

**Batch 1 and a-20 remain partial, not accepted.** This continuation stays on
`arena/fd6f0482-gsu-connect`. No commit, push, merge, deployment, SQL change,
migration application or production write was performed.

## Reference and real capability boundaries

`tests/reference/original-a.html`, `SHEETS.attach` / `ACT.attach` around lines
1377–1380, has six tiles in order: **Photo, Camera, File, Poll, Location,
Contact**. Its Photo/Camera/File actions immediately append sample media/file
messages. Poll and Contact display placeholder toasts. Location displays a
“live for 15 min” toast without implementing geolocation or live tracking.
Those simulations are not working production capabilities.

The real app previously substituted Event for Location and removed Poll from
DM grids. It now keeps the six source tiles for both group/direct conversations,
with Event retained as a separate **Share an event** action rather than a silent
substitution. This extension still changes sheet height and remains a visual
parity gap. The composer action uses the source's accessible name **Attach**.
The Contact tile uses a person icon instead of an address-card icon.

- Photo and Camera invoke real synchronous file-picker actions; Camera retains
  `capture="environment"`. A browser/device may still choose its own picker.
  Native camera permission, camera availability and actual camera capture are
  not certified by checking that attribute.
- File invokes the real document picker. Cancellation sends nothing. Empty and
  oversized documents and corrupt images keep explicit failure handling.
- Files/images require a real selection, preview and explicit send, followed by
  storage upload and message acceptance. No sample image, document, upload or
  sent-message success is fabricated to match the prototype.
- Poll opens the existing real group poll builder. In a DM it explains the
  existing group-only restriction, without posting or pretending to post.
- Location opens an explicit unavailable explanation: no coordinates were
  requested or shared. It does **not** request browser geolocation, implement
  a static-map substitute or claim the source's unsupported live tracking.
- Contact opens the real approved-directory picker. Event retains its real
  custom-reminder/upcoming-calendar share flow, separately from the source grid.

## Dialog ownership, failure and race corrections

All five attachment destinations—group poll, photo preview, document preview,
event share and contact picker—now use the existing named, focus-managed
`GlassSheet`, instead of bespoke scrims without the shared keyboard lifecycle.
This retains a single focus/Tab/Escape/Back/scroll-lock implementation. Preview
Escape/native Back dismisses the preview before leaving the room; this was
missing from the Chats overlay ordering. The header close remains available
during a send, even while form edits/submission are disabled.

Media/contact send errors are rendered **inside their owning dialog**, not only
in the transcript behind it. Photo captions/document notes and selections remain
available for retry. Poll/event errors are accessible alerts too. Offline
submission fails promptly without starting a storage/message request. New field
labels make captions, document notes, poll options and event inputs accessible;
flex/date controls retain narrow/XL sizing constraints.

`RequestScope` provides a synchronous per-context lock and generation checks:
account, room, active route and preview/dialog identity invalidate prior UI
callbacks. It prevents same-event-loop duplicate submissions and late completions
from clearing a new preview, closing a newly opened contact picker or erasing its
search. Finishing an old request cannot unlock a newer request. Unmount also
invalidates work. These guards do **not** cancel accepted server writes or make
sends transactionally idempotent across devices.

Native picker ownership includes account, room and a captured request scope,
so a picker opened before navigating away cannot attach into another room—or
into a later visit to the original room. File-selection generations invalidate
older image processing; stale image previews are revoked instead of published.
Existing object-URL cleanup on dismissal/unmount remains. Attachment dialogs are
closed when Chats becomes inactive. Only text drafts are persisted by the
existing room draft mechanism; this is not persistent media-upload recovery.

## Contact privacy and directory behavior

A newly shared contact message no longer includes `contactIdNumber`. A sender's
ability to view an ID does not authorize redistributing it to every recipient
and future group member. The service also rejects an unapproved contact before
inserting a message. This is a new-payload correction, **not** retroactive removal
of ID numbers from historical messages or exports.

The picker filters to approved profiles and keeps richer already-loaded profile
data when merging the deliberately minimal public search RPC results. Directory
pending/failure/retry states are explicit; a failed search is not mislabeled as
an empty result. Existing loaded matches remain available. Initial directory
loading/refresh error props are passed from the signed-in shell. Cancelled or
superseded searches ignore late results. The picker is the GSU public directory,
not an operating-system address-book permission/request.

The View Once preview copy no longer promises permanent deletion of every copy;
it explicitly warns that recipients may capture a copy. Actual View Once server
behavior was not reimplemented or newly certified in this continuation.

## Source-derived visual evidence

```sh
CHROMIUM_PATH=/path/to/chromium node scripts/capture-prototype-attachments.mjs
```

This sandbox additionally uses `LD_LIBRARY_PATH=/tmp/al2023/lib`. Output defaults
to ignored `qa-tour/reference/parity-attachments/` (override
`PARITY_ATTACHMENTS_DIR`). The completed capture is **4 pairs / 8 PNGs**:
group/direct grids × light/dark, at 393×852. Source-derived messaging identities,
room/message text and fixed time use the existing local REST double. External
requests are blocked. No production CSS or successful outcome is patched.
Only the source's simulated OS/frame is removed.

Source SHA-256 remains
`03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.
The final manifest/hash/count and correct direct/group source text were verified.
Manually inspected group-light and direct-dark pairs. The initial capture used
`atlasGo('sheet', 'attach:fatima')`, but the source atlas **hardcodes a class
thread beneath every attachment sheet**. The corrected script navigates to the
actual intended thread, waits for the source push to settle, and clicks that
thread's real Attach control. Final direct screenshots show the actual direct
thread; the flawed initial underlying-thread pairing is not final evidence.

Visible differences remain: Event extension/overall sheet height, internal
spacing and margins, glyphs/contrast-safe palette, blur/scrim/materials and
underlying room/header/presence/read/media data. No pixel threshold or visual
sign-off is inferred from a completed capture. Real previews, failure/retry and
permission/cancellation paths cannot be compared to the source's fabricated
instant attachment messages as though they were equivalent.

## Bounded validation

Final current checks pass: **86/86 browser TAP tests across five files** and
**73/73 isolated unit files / 595 TAP tests**, including wrappers. Lint, build
and budget pass: **140.9 KB first-load JS / 200; 30.6 KB CSS / 40** (plain build).
`git diff --check` passes. Final logs use `/tmp/attachments-final-current-` with
`browser`, `unit`, `lint`, `build` and `budget` suffixes. Exact commands are in
`validation.md`. Relevant suites:

- `chat-attachments-browser`: source six-tile order and ≥44px controls; 393px,
  320px dark/XL and 1280px geometry; honest Location/DM-Poll with zero location
  requests or messages; real camera/file chooser contracts and cancellation;
  corrupt/empty inputs; preview Escape/native Back; failed document upload and
  retry with duplicate-submit lock; offline photo-caption retention; contact
  errors/retry and actual payload privacy; rejected unapproved profile; directory
  failure/retry; late accepted contact/document sends; picker room/visit ownership;
  and narrow preview/poll/event/contact geometry and keyboard focus.
- `chat-thread-browser`, `chat-info-browser`, `chat-composition-browser`,
  `new-group-browser`: affected shared messaging/navigation regressions.
- `scoped-request.test.ts`: immediate locking, stable context, invalidation on
  account/room/route/preview change, stale finish isolation and unmount/capture.
- `modal-semantics.test.mjs`: remaining custom scrims keep semantic checks; all
  five attachment replacements are explicitly asserted to use named GlassSheet
  dialogs and the shared focus implementation.

Initial tests incorrectly expected “Send Document” instead of the existing
“Send File” action and parsed the service's prefixed message envelope as raw
JSON. Corrected those test assumptions. The initial unit run's minimum-custom-
scrim count also became obsolete after five custom scrims moved to GlassSheet:
the remaining-scrim floor is now 13 and a new test explicitly audits all five
replacements, rather than removing modal-semantic coverage. Final results must
be used instead of summing overlapping earlier runs.

No database suite/live-schema verification, full-browser sweep, real native
camera/gallery permission matrix, genuine camera capture, live tracking,
multidevice/realtime send matrix or production upload was performed. Storage
success/failure tests use synthetic bytes and local HTTP responses. Orphaned
storage objects after a failed message insert, resumable uploads, duplicate sends
across devices and historical contact-payload cleanup remain unresolved. The
source's Location capability, full appearance/action parity and Batch 1 closure
are still open; none is an accepted scope reduction.
