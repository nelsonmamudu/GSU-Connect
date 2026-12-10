# Final Interface Blueprint — alignment & build order

This records how the uploaded design sources map onto the production Vite + React +
Supabase app, which decisions were locked with the product owner, and the order we
rebuild the UI without breaking product, privacy, accessibility or bundle invariants.

## 1. Source hierarchy

1. **`DESIGN-BLUEPRINT.md` + `index-2.html` (`10-styles.css` … `60-boot.js`) — FINAL.**
   Marked *"Status: FINAL. Stop exploring. Build this."* Wins every visual,
   container and interaction clash.
2. **React v2 Redesign Studio / 46-page PDF (`Part1–3.tsx`) — earlier draft.**
   Still authoritative for backend/feature parity (§04 component fates, §08 chat
   rules, §16 tables/RPCs) wherever Final is silent; overridden where Final rules.
3. **Next.js / Drizzle starter files — ignored as a stack.** They only hosted the
   static HTML prototype. Production stays on Vite + React + TypeScript + Supabase.

Local reference copies of the uploads, rendered Final screenshots
(`.design-reference/shots-final/`), pre-redesign baseline screenshots
(`.design-reference/shots-current/`), the 71/71 Screen Atlas audit
(`.design-reference/atlas-results.json`) and capture scripts live in the
git-excluded `.design-reference/` directory.

## 2. Locked product-owner decisions

- **Profile member card:** show the Final green + gold sun **Member card** inline on
  Profile **and** make tapping it (or `My card`) open the locked 3D-flip
  **`My connect card` sheet** (`src/components/ConnectCard.tsx`, reduced-motion instant
  swap, `Share card`, resets to front — `docs/product-invariants.md` §1,
  `npm run test:connect-card`). Neither drops the Final look nor the rotating card.
- **Welcome screen:** adopt the Final calm washed design (green/gold wash in light,
  dark surfaces + wash in dark), floating notice/chat/class mini-cards, bold sans
  `GSU Connect` title, green `Create account` + neutral `Sign in`. Replaces the v2
  full deep-green poster hero.
- **Execution:** ship in small, verified phases (each checked visually against the
  Final reference screenshots at 393×852 light + dark plus wide desktop, and
  click-tested before moving on).

## 3. Final rules that override v2

- **Colour:** tint `#0A7A4F`, tint2 `#12A56C`, deep `#0B3D2E`, gold `#F6B91A`,
  system red `#FF3B30`. Light canvas `#F2F4F1` / card `#FFF` / card2 `#F4F6F3`;
  dark canvas `#070A08` / card `#151917` / card2 `#1D2220`; dark tint text `#4BE0A0`.
  - Solid buttons/chips/FAB stay rich `#0A7A4F` + white (`--brand-fill`) in BOTH
    themes; text/icons/borders use theme-adaptive `--brand` (`#0A7A4F` light,
    `#4BE0A0` dark). All text/muted roles keep WCAG AA ≥ 4.5:1 (`tests/palette.test.ts`).
- **Type:** one SF-first sans (`-apple-system` / `BlinkMacSystemFont` / `SF Pro`,
  self-hosted `Instrument Sans` offline on other platforms) for display AND body.
  Bricolage Grotesque and DM Sans retired. Serif (`New York` / self-hosted
  `Newsreader`) only for official notice headlines and whisper/empty quotes.
  Monospace only for matric/IDs/timers.
- **Wash (RULE 4):** ONE `--wash` on every screen — green top-left + gold top-right
  (light 15% / 18%, dark 22% / 12%). Per-tab washes removed.
- **Selected states:** filter chips fill with green + white (not black/ink); active
  mobile tab and desktop rail item use `tint @ 11%` (`--tint-bg`) capsule with tint
  text/icon; segmented control is a 12px `--fill` track with a lifted surface thumb.
- **Badges:** green = chat unread (tab + row); red = system/notification alerts.
- **Radii & elevation:** cards/groups 22px with 0.5px hairline and no shadow; notice
  24px; hero 28px (the only card with a coloured shadow + gold sun disc); sheet 38px.
- **Header:** one glass capsule `[contextual action][bell]` + avatar on all 4 tabs
  (Pulse Search, Chats Compose, Campus Flame, Explore Filters); collapses to a glass
  bar with centred 17px title on scroll; 42px chevron-only glass back button.
- **Containers:**
  - **Pushes:** Post detail + replies, Notifications, Search, Chat thread/info,
    Notice board/detail, Timetable, Library, Calendar (month grid), GPA,
    Study partners, Person/Lecturer profile, Listing/Ride detail, Profile, Settings
    and every Settings subpage, Review queue.
  - **Sheets:** Create, all 9 composers (including New group), New chat, Filters, Attach, Class check-in,
    Ride request, Add to schedule, Edit profile, Share, Report, Legal.
  - **Covers:** Moments viewer, Camera → Moment, Focus room.
  - **New group exception (10 December 2026):** preserve the locked GlassSheet
    composer rule in `product-invariants.md` §2.3 rather than silently replacing
    draft/back behavior with the prototype's push. Content/selection styling
    follows the reference; `prototype-fidelity-plan.md` Pass 2 records tests and
    the intentional container difference.
- **Feed & rooms:** Pulse posts are full-bleed white rows separated by hairlines
  (X/Facebook density), pinned green-tint Official notice card with serif headline +
  `Read in Campus ›`; Whispers keep moderation notice + near-black violet-glow serif
  quote cards.
- **Wide ≥1000px:** 216px glass sidebar with tint-selected items + `Create` button,
  720px centred content column, same top-right capsule + avatar.
- **Launch scope (`src/config/launchScope.ts`, `tests/launch-scope.test.tsx`):**
  `marketplace: false`, `ridesErrands: false`, `voiceCalls: false`,
  `anonymousComments: false`. Adopt Final's Explore *layout* (search above tabs,
  header Filters, People / Market / Rides segmented) while keeping Market & Rides
  as **Coming soon** previews (never mount deferred tables/views), keep Hausa as
  Coming soon in Language, and keep voice calls hidden — even though the static
  HTML prototype renders demo listings/rides.

## 4. Build order & verification checklist

- [x] **Phase 1 — Tokens, type & single wash:** Final palette + AA text/fill split,
      SF-first font stack (Bricolage/DM Sans removed), `--wash` everywhere, Final
      radii/motion tokens, browser-bar/manifest colours, Final-spec guardrails
      (`tests/palette.test.ts`, `tests/create-doors.test.ts`).
- [x] **Phase 2 — Primitives & data states:** 50pt primary buttons, green-filled
      `Chip`, 14px `--fill` segmented control + 11px lifted thumb, 22px hairline
      list groups (`ListGroup` / `ListRow` / `Toggle`), vivid 1.8px icon squircles
      (`IconTile`), green/red badge split (`Badge` + `RoleBadge`), shared data
      states (`SkeletonRows` / `StateBlock` / `OfflinePill`, `EmptyState` now
      delegates to `StateBlock`), 38px sheets with full-width centred grabber and
      110pt pull-dismiss, 14px `--fill` form controls, Final Create tile grid.
      All interactive boxes keep real ≥44×44 bounds (`touch-targets` fixture now
      mounts these primitives directly); context-menu popovers land with their
      consuming screens in Phases 4–5.
- [x] **Phase 3 — Chrome & navigation:** single `[action][bell]` capsule + avatar
      `ScreenHeader` with collapsing centre title, 42px back circle, tint-thumb
      `TabBar` (scroll-down minimise ≥90px) + red system tab/bell badges (Rule 11:
      chat-row unread pills stay green), ≥1000px-only 216px tint-selected
      `DesktopRail` + 240px offset / centred ≤720px column, pushed `Notifications`
      route (`?notifications=1` wired), compact `Profile` bar + settings gear,
      420ms `backwards`-fill push transition, ref-counted `GlassSheet` scroll lock.
- [x] **Phase 4 — Four tabs:** Pulse → Chats → Campus → Explore (including Post
      replies push, pinned Official card, Whisper card, thread bubbles, Campus Today
      timeline + month Calendar + Focus cover, Explore search-above-tabs + Market +
      Rides + header Filters). Wide layout: `PulseView` collapsed from its legacy
      `xl:` two-column feed+notices grid to Final §4.4 single ≤720pt column
      (notices/events surfaced inline), header→Moments gap tightened, `20261245`
      live migration + PGlite suite (`test:phase4`, 25 checks), dedicated
      `PostScreen` replies + `SearchScreen` pushes, Timetable (Mon–Fri timeline,
      Class chat + Remind + personal schedule RPCs) / Calendar (Mon-first grid,
      4-kind legend, RSVP RPCs) / GPA ring / Study partners / Explore People·Market·Rides
      previews. Verified: `phase4-qa` 15/15, `click-audit` 58/58, `phase3-qa` 12/12,
      all secret-free unit + browser-fixture suites green, first-load JS 199.8/200 KB.
- [x] **Phase 5 — Create, composers, Profile & Settings:** Create grid + 9 composers,
      Edit profile / Share / Report sheets, Profile + inline Member card opening the
      locked 3D-flip Connect Card sheet, Settings + subpages + review queue.
- [x] **Phase 6 — Signed-out & gates:** Final Welcome (single calm wash, 92px
      `.gx-logo-mark`, 3 `.gx-float-card` glass cards, 40px `GSU Connect`, 56px
      primary + glass CTAs, hash-free Terms/Privacy sheets, desktop 2-col split),
      Sign in / Forgot / Check inbox / Set password / 3-step Sign-up (3-bar
      `.gx-step-bar`, 22px `.gx-inset-group` fields via `Field insetLabel` +
      `Input inset` + `DepartmentPicker variant="inset"` with unclipped mobile
      bottom sheet, `.gx-role-seg`, `.gx-shake` + red invalid row wash, eye toggles,
      Final round-check consent rows, visible 4-segment strength bars), Final
      `StaffPathPicker` radio rows + primitive-based `StaffProofAction`/`StaffVouchInbox`,
      and Pending / Rejected / Suspended gates (`.gx-gate-hero` 14% tone wash + 56px
      gold hourglass / red X / `#8E8E93` lock seal, `.gx-tline` review timeline,
      reviewer/suspension reason card, inset account summary + inline detail/recovery
      editors, Final CTA stack incl. mailto Appeal + Resubmit). Signed-out and gate
      screens now call `useDisplayPrefs()`. Production invariants kept: sign-up order
      stays 1 Details → 2 Account → 3 Proof (skippable), Turnstile, cooldown/lock,
      draft persistence, `?invite=`, OCR, graduate year, recovery-email editor on
      gates; no fake Face ID button or demo hints. Verified: `phase6-qa` 15/15,
      `phase3/4/5-qa` 12/12, 15/15, 18/18, `click-audit` 58/58, `test:browser` 6/6,
      masked Final-vs-current diff composites in `.design-reference/diff-phase6/`,
      first-load JS 199.1/200 KB, CSS 27.9/40 KB.
- [x] **Phase 7 — Motion, accessibility & full QA:** push parallax, sheet drag
      physics, haptics, Dynamic Type S–XL (`--ts`), Reduce Transparency, dark sweep,
      53-click audit + browser-fixture suites + screenshot diffs vs Final references.
      Evidence: lazy `PushedShellLayer` + `useEdgeSwipeBack` + `useMobileThreadMotion`
      deliver 420ms push / `-26%` + `brightness(.9)` parallax / 360ms pop (nested
      pushes included) with zero resting transform containing blocks;
      `scripts/vite-dynamic-type.mjs` scales all CSS type by `--ts` while root rem
      stays 16px (XL ≤400px icon-only tabs + stacked action rows); `GlassSheet`
      mobile touch drag (>110pt hysteresis tick, rubber-band overdrag, live scrim
      fade) + `transitionend` exit unmount (no 240ms cut-off); §3.6 haptics sweep
      gated by master switch; opaque tiers drop `.glass-bar` feather mask and make
      sheet footers opaque; unique notification realtime topics fix strict/bell↔inbox
      resubscribe crash. Gates: `test:phase7` 7/7, tsx 269/269, `test:browser` 11/11,
      `launch-scope:browser` 8/8, `touch-targets` 4/4, `reduced-motion` 1/1,
      `phase3/4/5/6/7-qa` 12/15/18/15/19 passed, `click-audit` 58/58 (0 page errors),
      Final-vs-current diff composites in `.design-reference/diff-phase6/` and
      `.design-reference/diff-phase7/`, first-load JS 198.6/200 KB, CSS 28.3/40 KB.

Every phase must keep green: `npm run lint`, `npm run build`, `npm run check:budget`
(≤200 KB first-load JS, ≤40 KB CSS gz), `test:palette`, `test:liquid-glass`,
`test:create-doors`, `test:connect-card`, `test:modals`, `test:launch-scope`,
`touch-targets`, `reduced-motion`, and the browser-fixture suites.
