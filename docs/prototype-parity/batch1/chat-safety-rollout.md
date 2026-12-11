# Chat safety continuation — implementation and release boundary

This is implementation evidence, not parity acceptance or permission to deploy.
No migration, report, block, membership removal, push or deployment was made to
production during this work. All write-path tests use synthetic HTTP or a
disposable PGlite database.

## Supported paths

- Info → Report group / Report <first name> → Report: the prototype's five reason
  rows and private-review wording. The UI waits for a confirmed report ID before
  showing “Thanks — admins will review this”. A missing RPC shows an explicit
  unavailable message; errors remain in the sheet for retry.
- Group reports are conversation targets, with **no** fabricated message ID and
  **no** falsely accused creator. Direct-chat reports derive the actual other
  member on the server. The client cannot choose reporter or accused user IDs.
- Info → Block / Unblock: a centered confirmation, cancel and retry, backed by
  the existing own-profile block list. A successful HTTP response returning no
  updated profile is not treated as confirmation. Wording intentionally does
  not promise hiding shared group messages or posts without such enforcement.
- Info → Leave group: centered confirmation, cancel and retry. Only explicit
  `group_type='custom'` rooms may be left by the RPC. It deletes only the
  caller's membership, verifies one row was removed and never deletes the room.
  Elevated moderation visibility is not revoked by leaving ordinary membership.
- Class/managed-room Leave explains the restriction and offers Mute instead.
  This means **set muted**, not toggle; an already-muted room stays muted.
  Mute failures remain visible rather than closing with a success indication.
- Info → Starred messages now pushes the real Saved page, including bookmarked
  posts, instead of substituting the old starred-message modal. Info →
  Encryption & privacy pushes the real Privacy & access page. Explicit return
  ownership keeps the room/Info/draft beneath both pages for shell Back, Android
  Back, Escape and edge-swipe targeting. Opening a saved message reveals its
  actual transcript even when it belongs to the already-active room.
- Privacy is explicit about lack of end-to-end encryption, automatic eligible
  campus/class access and authorised moderation. The prototype's unsupported
  encryption/visibility assurances are not silently adopted.

## Unapplied migration

`supabase/migrations/20261258_chat_safety_actions.sql` follows the repository's
existing append-only version sequence; its filename is not a claim about the
calendar date. It adds explicit report target shapes to the existing moderation
queue and the two narrowly scoped security-definer RPCs. Legacy message reports
remain supported. Report inserts validate the real message/chat/sender relation;
ordinary clients cannot directly insert a non-message target. RPCs require an
approved account and accessible room. Anonymous/PUBLIC execution is revoked.
All object references are qualified and functions use an empty search path.

New nullable targets are understood by the moderation UI and service guards:
conversation reports offer neither Delete Message nor Suspend User; member
reports have no Delete Message action. Database constraints also prevent an old
cached moderation client from recording `message_deleted` or `user_suspended`
resolutions against incompatible targets. Existing admin review/dismiss paths
and existing elevated access policies are retained, not broadened.

**Release prerequisite:** review and apply this migration through the repository's
normal staged release process before enabling these two actions in a deployed
client. An unupgraded server deliberately cannot report or leave successfully
through these controls. This continuation has not applied it, certified a live
schema, or authorised a release. Existing direct-message blocking uses the
already-existing backend path.

## Remaining discrepancies

The source has illustrative media, member totals, unread/presence/read states,
visibility toggles, pretend successful block/leave actions and self/saved-message
chat data that are not all backed by production capabilities. They are not
fabricated here. Source/app pairs also still show avatar/role/material/spacing
and underlying-scroll differences. The new safety states and Saved/privacy
screens are partial, not accepted; all 95 ledger states remain open or partial.
Full account/privacy-settings parity remains Batch 3. Full device/realtime,
cross-account, offline and native behaviour remains uncertified.

## Merge integration with current main

The unapplied chat-safety file was renumbered from 20261255 to **20261258**
because main already uses 20261255–20261257. The original public-function
allow-list migration/rollback are unchanged. The new RPCs have explicit reviewed
manifest entries (authenticated only, not anon/PUBLIC), and append-only
`20261259_public_function_allow_list.sql` refreshes the complete allow-list after
20261258. Its paired rollback and composed-chain tests preserve the security
changes from main, including service-only recovery helpers. Both new migrations
remain unapplied and require staged release review. No remote SQL was executed.
