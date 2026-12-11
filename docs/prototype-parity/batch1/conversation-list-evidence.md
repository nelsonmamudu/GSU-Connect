# Batch 1 — conversation-list action continuation

Date: 2026-12-10. **Partial evidence, not acceptance of a-02 or Batch 1.**

## Source and bounded corrections

Preserved source: `tests/reference/original-a.html`, SHA256
`03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.
Rows and list actions are at lines 947–967 (`MENUS.chat` and `ACT.chat*`).

- Row options now use a transparent-background, anchored 250px floating menu,
  not a bottom sheet. Source order/labels are Pin/Unpin, Mark as read/unread,
  Mute/Unmute, Archive, Delete. Archived rows add the real Unarchive inverse.
  Positioning follows the row, clamps to the viewport and permits internal
  scrolling. The existing message-menu presentation is retained.
- Mark as read no longer navigates into the thread. The service checks the
  membership update error and affected rows before storing a read timestamp,
  recording/broadcasting a receipt or announcing a successful read.
- Mark as unread is an explicit **device-local reminder**. It does not retract
  read receipts or claim server-side unread synchronization. Counts use the
  actual effective unread floor, not a stale pre-read raw count. Opening the
  conversation clears the reminder; reload preserves it when storage works.
- Archive remains a reversible device preference. Delete is no longer an alias
  for Archive. Its centered confirmation honestly explains that it hides the
  conversation from this account's list on this device, **does not erase
  messages or leave the group**, and can return on a newer message or reopening.
  Deleted conversations disappear from both the list and room rail, not into
  Archived. Membership, pin preferences and messages are not rewritten by Delete.
- Selecting Delete dismisses the context menu before opening its confirmation.
  Cancel, Escape and Android Back leave no second options overlay behind.
  Shared focus trapping, focus restoration and scroll locking remain in use.
- Device preferences are keyed by account, with validated legacy archive import,
  synchronous updates, shared App/list subscriptions and cross-tab invalidation.
  A storage-write failure keeps the change in memory and visibly warns that it
  may reset on reload. It does not claim durable persistence.
- Pin/mute/read writes share a synchronous request lock and account/active-route
  scope; late UI completions cannot affect another account. Older mute fetches
  cannot overwrite newer fetch results or a newly initiated optimistic change.
  Mute failure rolls back; errors remain retryable through the row menu.
- Mute success says **until you unmute it**. The source's "Muted for 8 hours"
  toast is not copied: the real service stores a boolean, not an expiry timer.

## Paired visual evidence

Command:

```sh
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib \
  node scripts/capture-prototype-list-actions.mjs
```

Ignored artifacts: `qa-tour/reference/parity-list-actions/`:

- `menu-{light,dark}-{app,reference}.png`
- `delete-confirmation-{light,dark}-{app,reference}.png`
- `capture.json` with source hash, scope, visible text and limitations.

Four pairs / eight PNGs use 393×852 viewports and source-derived synthetic
identities/memberships. The menu is opened for the same class conversation in
both implementations; Delete is opened through the actual source menu action.
The preserved HTML is unchanged. Only its outer demonstration/device chrome is
removed for the comparison. The real app uses its shell and production
components with a local REST double; no production data is read or changed.

The light menu and dark confirmation pairs were manually inspected. The
floating menu hierarchy and destructive action order are closer to the source.
Underlying list/rail/chip height, row position, unread aggregation, omitted
self-chat, sender preview/avatar/role/material details and icons still differ.
The honest longer deletion explanation makes the confirmation taller. These
captures are not a pixel sign-off and do not certify every list/action state.

## Validation records

Results and exact final counts are recorded in
[the validation log](validation.md#conversation-list-action-continuation).

The expanded list suite covers keyboard and long-press targeting; source menu
order; viewport containment/focus trapping; Mark read without navigation;
unread reminders/reload/opening; read-write rejection/retry with no false local
receipt; Archive persistence/restore; Delete cancel/confirm/reload and untouched
server membership/messages; removal from the room rail; storage rejection;
duplicate pin/mute taps, failure rollback and retry; dark large-text landscape;
Escape and Android Back. Earlier list tests were updated to the already-landed
New group push/required invitation selection, not removed or skipped.

Unit checks cover malformed/legacy preference data, independent account keys,
synchronous updates, deletion watermark/new-message behavior, reopening and
blocked storage. Existing request-scope tests cover invalidation/duplicate locks.
Shared messaging checks cover the existing attachment, Info and thread paths;
the Info archive assertion now inspects the new account-scoped preference
format rather than the legacy storage key.

## Open boundaries

No native device, real realtime race, multidevice, deployment-environment or
production authorization certification. Pin limits still rely on the existing
service/server policy; this is not proof of an atomic multidevice pin limit.
Cross-device unread reminders and server message/history deletion are not
implemented. Timed mute is not implemented. More source-matched action/state
captures, exact visual closure, real storage/device failure checks and the full
role/offline/realtime matrix remain open. A newer-message return is covered by
the pure watermark test, not a live realtime-delivery claim.

No commit, push, merge, deployment, SQL change, migration application or
production write was performed for this continuation. a-02 remains partial.
