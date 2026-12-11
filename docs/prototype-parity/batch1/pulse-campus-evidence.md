# Batch 1 continuation — Pulse composition, Moments and Campus root

**Partial. No screen or batch is accepted as complete.** Work stays on
`arena/fd6f0482-gsu-connect`. No commit, push, merge, deployment, applied
migration or production data write.

## Implemented corrections

### Pulse

- **For you is mixed**, as in `R.pulse`: approved named posts/polls and anonymous
  Whispers can coexist in server order. The old named-only room also performed
  an unrequested department-first ranking. My dept remains a department-scoped
  named stream; Whispers remains anonymous-only with its moderation disclosure.
  Approved/expiry/audience guards and the anonymous comment launch restriction
  remain. The mixed feed does not fetch/unmask anonymous authors.
- Removed the extra calendar-summary card above Moments. The comment claiming
  the prototype led with that card was false: the actual source starts with
  Moments, tabs and composer. Existing inline Calendar access is retained. A
  real active radar alert still has an explicit extension surface; it is not
  declared source parity.
- **Composer avatar and text are separate taps.** In the actual shell the
  avatar opens the signed-in Profile; Back restores Pulse and its selected
  segment. The text/Post control still opens the real composer. The compact
  34px avatar and painted 32px Post pill sit in >=44px actual hit targets.
  My dept uses the same literal “What's happening on campus?” trigger, not the
  earlier rewritten department-specific prompt.
- The non-source category tab strip is no longer inserted into the pushed
  Pulse Whispers root. Category filtering remains on the standalone legacy
  feed where the utility chrome belongs.
- Empty segments now use the source **“Campus is quiet” / “Be the first to share
  something with campus.” / “Write a post”** pattern. Whispers' empty-state
  action still composes anonymously rather than defeating its identity lock.
- “You're all caught up. Go to class.” is not shown on an empty stream or while
  more server pages exist. The extra large graduation tile was replaced by a
  small inline icon. Existing My posts/moderation access remains available.
- My dept no longer falls back to another department's notice when there is no
  matching notice. Missing RSVP wiring no longer invents success/Going state;
  error rollback, pending disable and actual confirmed retry remain functional.

### Moments and type

- Story rings now show the **real public author avatar/initials**, as in the
  source, rather than eagerly drawing video thumbnails. The actual video
  viewer/upload/permissions/error paths remain; a thumbnail is not successful
  playback. `fetchMoments` already resolves public authors and now retains their
  optional public photo/preset-avatar fields for the rail.
- Matched the source's 64px avatar inside a 75px padded ring, 68px story columns,
  rail padding and smaller own-story column. Source-bright avatar gradients
  versus accessible production gradients are still a visible difference.
- The Linux comparison exposed a genuine type-stack mismatch: a custom
  Newsreader fallback changed serif headline metrics where the source falls
  back to the platform serif. The shared serif stack now follows the actual
  supplied `New York / Iowan Old Style / Charter / Georgia / serif` order.
  The font assets are not deleted. Pulse's official headline opts out of the
  app's global balanced wrapping, which the source does not apply.

### Campus

- Added the missing **Today → Timetable** action. A genuine free day still shows
  Today and the source's “A free day.” wording, rather than silently removing
  the section. Loading/error with no schedule cannot claim a free day or show a
  conclusive “nothing upcoming” hero.
- Today rows keep times alongside the course instead of stacking them on
  phones. The source hierarchy is course code, then actual session title/venue,
  then 24-hour `08:00 – 10:00` range. Current/live status remains accessible and
  indicated by the real status dot/time; it is not replaced by the source's
  hardcoded status flags.
- The source really uses serif/italic for **A free day.**, contradicting the
  older general type guard. There is now one component/path/adjacent-marker/
  class-scoped exception, with a test that rejects it outside Campus or without
  its marker. General italic/serif prohibitions were not disabled.
- Found and fixed shared-account check-in leakage while exercising the root:
  session marks are keyed by UID, component state resets on account change,
  legacy shared marks are not inherited, and sign-out removes both keyed and
  legacy check-in stores without removing appearance preferences. Storage
  failure is explicitly memory-only. Both stored and memory-only confirmation
  copy now says this is **not official attendance**. No QR scan/server
  attendance result is fabricated.

## Source comparison and reproducibility

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  node scripts/capture-prototype-roots.mjs
```

Use the appropriate Chromium paths for another environment. Optional output
variable: `PARITY_ROOTS_DIR`.

The capture uses the actual signed-in shell, real production components and
source-derived isolated HTTP records from `tests/prototype-roots-fixture.mjs`.
No production CSS is patched for a screenshot. Only the source's simulated OS
frame/chrome is removed. External traffic is blocked; no real account data is
used. Original source remains unchanged, SHA-256
`03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.

Verified output is **16 reference/app pairs / 32 PNGs**, eight destinations ×
light/dark: For you, My dept, Whispers, New post, Campus, Class check-in,
local-check-in confirmation, and scrolled toolkit. The JSON manifest saves text,
layout samples, source hash and fixture limitations. Generated QA images stay
in the existing ignored output directory; scripts/fixtures recreate them.

### Findings from actual image inspection

Reviewed light Pulse, light Campus and dark Whispers/check-in pairs. Initial
captures exposed the short story rings/oversized own-story column, composer
height, incorrect custom serif fallback and balanced official-headline wrapping;
those observations drove the refinements above. The production title now uses
source-matching serif fallback/wrapping rather than a narrower custom face.
This does **not** establish a full pixel or motion match.

**Important source contradiction:** with the source's Monday schedule and a
09:41 clock, `08:00–10:00 CSC 205` is ongoing. The prototype marks it done and
shows “19 min” until ENV 203 at 10:00. The actual scheduler correctly shows
**CSC 205 happening now with 19 minutes left**. The capture preserves both
outputs and documents the contradiction instead of changing the scheduler to
lie, altering its end time to force the screenshot, or calling the states
matched.

## Still-open differences, not approved substitutions

1. Root vertical spacing, source's smaller painted controls, material/ink,
   notification badges, avatars, role chips and exact caption geometry remain
   visibly different. Rail and serif corrections are not a screen sign-off.
2. Campus's source snapshot has inconsistent clock/status data; real scheduling
   behavior is retained. Hero controls, Today/header spacing, timeline row
   heights, toolkit sizing/count semantics and Coming up selection remain open.
3. Source check-in pretends to scan a lecturer QR and claims attendance is
   recorded. Actual check-in is explicitly a session-local mark, **not** a
   department attendance service. Source scan geometry and copy are different;
   there is no authorized live attendance implementation in this change.
4. Source's notice/event items share one curated feed. Production still inserts
   one real notice and one Calendar event through separate slots; insertion
   position, additional notices/events and complete empty/loading/error
   composition remain open. The source official item also says School-wide in
   Pulse but Faculty in detail; the fixture records that inconsistency.
5. No simulated source photos, video clips, file bytes, reply/vote/view totals,
   identity verification or anonymous author identity are manufactured. Root
   fixture videos deliberately have unavailable synthetic bytes; this is root
   rail evidence, not successful-video-playback evidence.
6. Real radar alerts and retained management actions are extensions. Anonymous
   replies remain launch-gated. Their visible differences are not accepted just
   because functionality is preserved.
7. For you mixed-content filtering is browser-tested, but complete realtime
   insertion, pagination across filtered streams, per-tab scroll restoration,
   offline/native media and every long-press/tap/state still require closure.
8. Shared serif stack correction also affects official/Whisper type elsewhere;
   bounded regression checks do not replace Batch 2/3 whole-app comparison.

Final validation numbers are recorded in `validation.md`, separately from these
remaining visual/action/data conflicts. **Batch 1 remains open.**
