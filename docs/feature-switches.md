# Feature switches

**The rule.** Nothing is deleted. A feature that is not in the first release is
built in full and shipped dark, behind a switch. Turning it on is a flag change,
not a branch, a revert or a second build. The design ships complete; the release
is a subset of it.

This page is the written list. If a screen is not in a feature named here, it is
expected to exist in the app and match its design screen. If it *is* here, it is
allowed to be dark — but the code must still be written behind the switch, so
turning it on is a QA pass and not a project.

| Key | Switch | At launch | Enforced by | Design screens |
|---|---|---|---|---|
| `moments` | Moments | on | table trigger (`moments`) | the Moments flow |
| `confessions` | Anonymous posts | on | table trigger (`confessions`) | the Anonymous flow |
| `class_checkin` | Class check-in | on | table trigger (`class_checkin_records`) | the check-in screens |
| `marketplace` | Market | **off** | not built yet | 19 screens |
| `rides_errands` | Rides & Errands | **off** | not built yet | 13 screens |
| `voice_calls` | Voice calls | on | table trigger (`calls`) | 3 screens |
| `anonymous_comments` | Anonymous comments | **off** | RPC guard on `submit_anonymous_comment` | 2 screens |
| `anonymous_chat` | Anonymous chat | off | not built yet | 2 screens |
| `sponsored_posts` | Sponsored posts | **off** | RPC guard on `deal_code` | 5 screens |
| `partner_portal` | Partner portal | **off** | not built yet | 5 screens |
| `gsu_plus` | GSU Connect Plus | on | table trigger (`gsu_plus_subscriptions`, `gsu_plus_payments`) | 6 screens |
| `paid_tickets` | Paid tickets | off | not built yet | 6 screens |
| `live_rooms` | Live rooms | on | table trigger (`live_rooms`) | 7 screens |
| `wrapped` | Wrapped | off | not built yet | 2 screens |
| `campus_clash` | Campus Clash | off | not built yet | 6 screens |
| `daily_drop` | Daily Drop | off | not built yet | 6 screens |
| `streaks_points` | Streaks, points and badges | off | not built yet | 7 screens |
| `stickers` | Sticker packs | off | not built yet | 2 screens |
| `spotlight` | Student of the week | off | not built yet | 2 screens |
| `creator_tips` | Tips for creators | **on** | Chapter 08 screens ship on; payment capture stays in the mock until the payments RPC exists | 3 screens |
| `security_captcha_enabled` | Quick check on sign-in | **off** | not built yet (the screen asks, nothing scores it yet) | 1 screen (`human-check`) |

The exact list of screen names per key lives in `src/config/features.ts`
(`screens`), so the comparison PDF can mark a screen "behind `marketplace`"
instead of "not built".

## Three states, never confused

1. **The registry default** (`src/config/features.ts`). What a fresh install gets,
   and what the app uses until the server answers. A switch must never block boot.
2. **The live value** (`public.feature_flags`). What an admin set today, read by
   the app in one call through `public.feature_flags_public()`.
3. **The server refusal.** The only one an attacker cannot ignore. A dark feature
   is enforced at the table (trigger) or in the function (`require_feature`), not
   only in the interface.

A switch with no server enforcement is a **bug**, not a shortcut. The test below
fails if a dark feature does not say how it is enforced.

## What "hidden" has to mean

- The screen is **absent**: no tab, no row, no greyed button, no "coming soon".
- A deep link to it does not open it; it lands on the nearest live screen.
- No push notification type, no admin tile, no analytics event for it.
- The tables are only created when the feature is built — and once created, never
  dropped.

## Turning one on

1. Read `beforeTurningOn` for the key in `src/config/features.ts`.
2. Check the server refusal exists and is tested.
3. Unhide the surfaces with `useFeature(key)` / `<FeatureGate>`; do not delete the
   code paths, the switch stays.
4. Flip it in the admin screen, which writes an audit row
   (`feature_flag_toggled`).
5. Run the feature's browser suite with the flag on **and** off.

## Where things live

| Thing | File |
|---|---|
| The registry | `src/config/features.ts` |
| Client read, hook, gate | `src/lib/featureFlags.ts`, `src/components/system/FeatureGate.tsx` |
| Server keys, public read, RPC guard | `supabase/migrations/20261324_feature_registry.sql` |
| Table triggers (existing) | `supabase/migrations/20261323_admin_launch_controls.sql` |
| Admin list and set | `admin_list_feature_flags`, `admin_set_feature_flag` |
| Test that they agree | `tests/feature-switches.test.ts` |

`src/config/launchScope.ts` still exists for the screens that read it. Its values
now come from the registry, so there is no second list to keep in step. New code
uses `useFeature()` or `featureEnabled()`.
