# Batch 1 — Notifications continuation

Date: 2026-12-10. **Partial evidence, not acceptance of a-10 or Batch 1.**

## Preserved source and corrections

Source: `tests/reference/original-a.html`, SHA256
`03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.
The four synthetic notifications are at lines 625–630; `R.notifications`,
`ACT.readAll` and `ACT.openNotif` are at lines 1221–1229.

- Replaced four filter chips with the source's three segmented choices: **All,
  Mentions, Notices**. Selection supports arrows/Home/End and survives inbox
  re-entry using validated account-scoped session storage. Storage failure
  leaves navigation usable but does not promise persistence across remounts.
- Original A's Mentions category includes a message and a post-like event, not
  literal tagged mentions. The real category groups chat notifications and
  supported post links, with the explicit explanation: “Message and post
  activity. Tagged mentions are not separately identified.” Other notifications
  remain in Notices. No mention-detection or like-delivery capability is invented.
- Removed the extra push-permission card above the inbox. User-initiated push
  enable remains in the existing preprompt and Settings, through `pushEnable`;
  already-granted token rotation still uses `syncExistingPushToken`. The inbox
  does not introduce a new permission request or bypass preference ownership.
- Kept Today/Earlier section hierarchy and moved each timestamp/unread dot into
  a trailing column. Titles/bodies wrap rather than clipping notification details.
  Invalid dates stay visible under Earlier with “Date unavailable”; future clock
  skew does not produce negative relative times.
- Kept Mark all read visible, disabled when loading/busy or no unread remains.
  Real empty inbox and empty category have distinct source-derived copy.
  Four skeleton rows, a retryable load error and reconnect refresh remain real
  data states, not hardcoded successful outcomes.

## Read and navigation semantics

Read writes use the existing authenticated RPCs, not local-only read claims.
A synchronous lock serializes individual/open-all writes and suppresses duplicate
navigation taps. A successful write with zero affected rows does not fabricate
read markers or decrement the count. Successful changes reconcile through a
fresh page/count read; rejected writes retain real unread state and show an
error. Opening a valid destination remains possible after a read rejection.

Read actions invalidate older in-flight loads. Visibility/realtime refreshes
cannot replace rows while a read write is pending; a fresh read after settlement
picks up new arrivals. Mark all's local update only touches IDs captured at
submission, not newly arrived rows. Realtime INSERT/UPDATE/DELETE and reconnect
can refresh the inbox. These local-double tests do **not** certify real realtime
publication, ordering or delivery across devices.

Account-keyed screen/bell instances plus generation/version checks reject stale
loads, writes and navigation callbacks after an account change or unmount.
Unsupported/missing destinations display an explanation instead of silently
ignoring the tap or fabricating a route. The read attempt does not grant access
to a linked destination; its normal authorization still applies.

A chat opened from Notifications now retains an account-and-chat-scoped return
entry. Its visible Back control is labelled **Back to notifications**, and both
that control and Android Back return to the inbox rather than dropping into the
Chats list. Ordinary Chats Back behavior is unchanged. The inbox filter survives
that return; exact scroll/focus/motion restoration through every destination is
not certified. Existing post/notice routes and return handling remain in place.

The service currently fetches the latest 30 rows. At that limit the UI explicitly
says older notifications are not loaded. This is not a pagination implementation
or a claim that a category has searched all older notifications. Mark all still
uses the server's whole-inbox RPC, as its label promises.

## Visual evidence

```sh
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib \
  node scripts/capture-prototype-notifications.mjs
```

Ignored output: `qa-tour/reference/parity-notifications/`:

- `all-{light,dark}-{app,reference}.png`
- `mentions-{light,dark}-{app,reference}.png`
- `empty-{light,dark}-{app,reference}.png`
- `capture.json` containing source hash, visible text, scope and limitations.

**Six pairs / twelve PNGs**, 393×852, use the unchanged source's four synthetic
notification titles/bodies/unread flags and actual app shell/local RPCs. Only
outer prototype demonstration/device chrome is removed. The real app receives
supported kind/link representations; no production code recognizes fixture
names or patches unread totals. Source fixed relative/date labels are not
copied into the runtime formatter.

The All-light and Mentions-dark pairs were manually inspected. The source's
system-like/approval artwork cannot be inferred reliably from the existing
backend kind alone, so those real system rows keep generic system icons rather
than title-based guessing. Material/gradient, icon geometry/colors, segment
height, header action height, separator offsets, wrapping/row spacing, bottom-tab
highlight and unrelated chat badge totals still differ. Mentions additionally
shows its honest capability explanation. No pixel sign-off.

The source's actual empty-array path says “Nothing here”; its explicit
`data=empty` variant says “No notifications yet.” The real empty inbox uses the
latter while an empty category uses the former. The empty pair deliberately
records that difference instead of concealing it. The fixture approval row has
no supported destination; the UI explains this rather than fabricating Campus
navigation. These are explicit capability/state boundaries, not completed parity.

## Validation and remaining scope

Final current browser/unit/build counts and iteration details are in
[the validation log](validation.md#notifications-continuation). The browser
suite uses only local synthetic RPC doubles and blocks external network.
The account-change fixture tests client ownership, not live cross-account RLS.

Remaining: exact visual closure; complete Post/Notice/Chat removed/unauthorized/
loading/error/Back/scroll matrices; offline cached-list presentation; older-page
retrieval; actual notification generation for likes/tagged mentions; real push
permission/delivery, native device and multidevice/realtime validation; full role
and accessibility/device matrix. No notification delivery or tagged-mention
support is certified by synthetic fixtures.

No commit, push, merge, deployment, SQL change, migration application or
production write. a-10 and Batch 1 remain partial.
