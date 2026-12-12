# Author identity on notices, posts and repository files

The server sets who wrote a row. The client does not.

## Where the name comes from

| Surface | Column | Rule |
| --- | --- | --- |
| Campus notices | `announcements.author_name` | `apply_scoped_approval()` copies `profiles.full_name` on insert. |
| Pulse named posts | `confessions.author_name` | `prepare_confession_insert()` copies `profiles.full_name` on insert. Anonymous posts store `NULL`. |
| Repository files | `resources.title` envelope | `apply_scoped_approval()` and `prepare_resource_author()` rewrite `authorName` and `authorRole` from the uploader profile on every write, in both envelope forms the reader accepts. An unparsable `__GSU_META__:` title stops the write. |
| Calendar events | `events.description` envelope | `prepare_event()` rewrites `authorName` and `authorRole` from the poster profile on every write. |
| Chat messages | `messages.content` envelope | `prepare_message()` rewrites `senderName`, `senderRole` and any shared-contact fields from the sender profile. |
| Chat quotes | `messages.content` envelope | `prepare_message()` fills `replyToSenderName` and `replyToSnippet` from the stored message that `reply_to_id` points at, and drops any forward credit. |
| Chat reports | `message_reports.message_text` | `prepare_message_report()` copies the text from the stored message. |

## Reviewer attribution

`announcements.decided_by`, `decided_by_name`, `decided_by_role` and `decided_at`
are cleared on every client insert. Only `review_announcement()` fills them, so
the "Approved by …" line always names a real reviewer. `prepare_announcement()`
still sets the status and `submitted_at`.

## What the reader shows

The app no longer displays an author name or role taken from a stored envelope.
A resource or event shows the joined profile, or a neutral label when the profile
is gone. Pulse posts and the shared post screen never select a profile by display
name: names are not unique, so a name is shown without a photo or role pill. A
reply shows its own server-stamped role badge.

A blank profile name becomes `GSU Member`. An account with no profile (system
seed data) keeps the stored name. The account-deletion path replaces the name
with `Deleted account`; the notice rule runs on insert only, so that sentinel
stays.

## Roles

`announcements.author_role` and the repository envelope `authorRole` also come
from `profiles.role`. The pinned Official card prints the role label next to
the name.

## Migrations

- `20261260_pinned_notice_author_identity.sql`
- `20261261_author_identity_posts_and_resources.sql`
- `20261262_attribution_followups.sql`
- `20261263_chat_attribution_and_group_guard.sql`
- `20261264_chat_message_attribution.sql`
- `20261265_chat_membership_guards.sql`
- `20261266_chat_read_state.sql`

## Group membership

A trigger on `chat_members` lets a non-staff caller add only themselves, or a
person who accepted an invite for that group. Staff keep the section-wide
provisioning path. A membership row can never change its chat or its user. A
new group that is not invite-only needs a staff account.

## Read receipts and typing

These live on the caller's own `chat_members` row (`last_read_at`,
`typing_at`). The row's `user_id` is pinned to the session by the update policy,
so nobody can post a receipt or a typing hint for another person. The old
public broadcast channel is no longer used.
