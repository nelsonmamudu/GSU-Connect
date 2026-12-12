# Author identity on notices, posts and repository files

The server sets who wrote a row. The client does not.

## Where the name comes from

| Surface | Column | Rule |
| --- | --- | --- |
| Campus notices | `announcements.author_name` | `apply_scoped_approval()` copies `profiles.full_name` on insert. |
| Pulse named posts | `confessions.author_name` | `prepare_confession_insert()` copies `profiles.full_name` on insert. Anonymous posts store `NULL`. |
| Repository files | `resources.title` envelope | `apply_scoped_approval()` rewrites `authorName` and `authorRole` from the uploader profile on every write, in both envelope forms the reader accepts. |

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
