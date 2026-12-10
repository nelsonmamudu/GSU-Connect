# Prototype fidelity implementation ledger

Updated: **10 December 2026**. Work is in progress; this is not a declaration of complete prototype parity.

## Authority and boundaries

- Target: the Temp prototype and Final Interface Blueprint, interpreted alongside `design-final-alignment.md` and `product-invariants.md`.
- Baseline: `temp-ui-ux-comparison.pdf` / `.md`, with paired images in `ui-ux-comparison/`.
- Research: `ios-design-research.md` covers Apple and all twelve requested social/messaging/video products. Sources and evidence limitations are included there.
- Preserve backend actions, roles, launch flags, authentication/recovery, moderation, uploads, drafts, back stack, focus and display preferences. A prototype’s fake success is not a replacement for real behavior.
- No production database, storage, deployment or connected service was changed in this pass. All browser verification used isolated synthetic data.

## Pass 1 — implemented and verified

| Area | Implemented | Verification | Not yet claimed |
| --- | --- | --- | --- |
| Signed Pulse | Continuous full-bleed solid timeline rows with hairline dividers; official/event slots stay inset | Real component fixture at 320, 393, dark 393, XL text 320 and 1280; no card radius/shadow or inter-row gap, post opening, inset insert and no page overflow | Every feed/menu/poll/media/moderation action or all backend states |
| Whispers separation | Existing anonymous card treatment remains separate | Fixture checks card retention and no signed-row leakage | Launch enablement; anonymous comments remain deferred |
| Chats filters | One horizontally scrollable strip; real ≥44×44px buttons; roving tab stop; Arrow/Home/End selection and off-screen focus reveal | Real signed-in app at 320, dark 393, XL 320 and 1280; selected tab/focus/geometry/overflow checks; existing Chats list browser suite | Thread restyling or every native keyboard/gesture case |
| Library discovery | Search and material categories visible first; Filters reveals scope and sort inline, with My Dept shortcut visible; active counts and complete Reset support | Real Repository view: hidden/open disclosure, SheetPicker department selection, My Dept scope shortcut, sort, My uploads, Offline, search/clear and reset | Full upload/download/preview/offline browser lifecycle, native file picker or new resource-card styling |

### Test-driven repairs during the pass

- The selected “All” conversation filter had a real width below 44px. Added explicit minimum width rather than lowering the test threshold.
- Browser-native focus scrolling did not consistently reveal the final filter after programmatic keyboard selection. Explicit nearest-edge scroll now accompanies focus, without scrolling the whole page to center the strip.
- The initial Library fixture omitted a required resource description; unmatched searches crashed the fixture. Corrected synthetic data and added uncaught-page-error assertions; production search logic was not relaxed.
- A test init script initially accessed the document before the root existed. It now waits for the root and checks that requested dark/XL styles actually apply.
- Reviewed feed-slot changes: inserts remain inside the existing `viewMode === 'feed'` render branches. No new insertion into moderation/Reported views.

### Verification results

Passed after changes:

- `npm run lint` (app/functions types, glass budget, type/emoji/target/select guards, hooks).
- `test:prototype-alignment`: 10 scenario subtests; all pass (11 TAP tests including enclosing test).
- `test:chats-list`: all 12 browser scenarios, including search/filters, menus, archive/restore, loading/retry, offline/reconnect, deletion, starting a DM and Android-back sheet handling.
- `test:touch-targets` (4 TAP tests including the negative fixture and enclosing test), `test:reduced-motion` (2).
- `test:palette` (17), `test:launch-scope` (13), `test:phase7` (7), `test:connect-card` (4).
- `test:offline-library` (7), `test:design-guards` (4), `test:primitives` (7), `test:post-polls` (7), `test:engagement` (10), `test:engagement-merge` (11), `test:modals` (1).
- Production build with non-production placeholder configuration; bundle budget: **175.1 KB first-load JS**, **30.1 KB CSS**, both below budget. This does not validate a deployed backend.

Browser invocation in this sandbox:

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium npm run test:prototype-alignment
```

The new suite is included in CI before Chats list verification. Its HTML/JSX fixture mounts actual production components, is not a new product route, and does not ship prototype/demo data in the application.

### Visual review

Saved after-pass snapshots (synthetic app data, 393×852): [Pulse](ui-ux-comparison/pass1/pulse-scrolled.jpg), [Chats](ui-ux-comparison/pass1/chats.jpg), [Library](ui-ux-comparison/pass1/library.jpg). These illustrate the implemented changes, not a pixel-diff certification.

Fresh synthetic-app captures were generated under ignored `qa-tour/reference/pass1/`. Pulse-scrolled, Chats and Library were opened and inspected at 393×852. They show the intended row/strip/disclosure changes. The capture runner reached Profile and Settings but timed out on a later profile/settings action; that sequence is **not** a completed settings audit. The old comparison PDF/images remain the immutable *before* baseline, not mislabeled after screenshots.

## Pass 2 — chat composition and shared sheet keyboard behavior

### Implemented

- **New chat:** one inset grouped action list instead of separate oversized cards; the redundant subtitle is removed. Names can wrap alongside role badges rather than being squeezed out by long badges. Suggested people and the existing role-gated notice action remain real controls.
- **Visible failure/recovery:** DM errors render *inside* New chat with a retryable person row, not in the obscured chat screen behind it. Unknown conversations fail fast offline; an already cached DM remains reachable offline through the existing service checks. Empty results have a working directory action, not just instructions pointing to a hidden button.
- **New group:** a quiet grouped name field, selected-count subtitle, removable selected-member chips, larger member names/subtitles and a single sheet scroll area. Ordinary students no longer see a redundant “Selected Members” scope tile. Admin scope options and department/level provisioning remain available, with explicit pressed-state semantics.
- **Selection integrity:** changing or clearing a search no longer discards remote member identities. Session drafts still store IDs only, resolving selected public profiles on reopen/reload. Missing members are explicitly removable and block creation until resolved/removed; they are never silently omitted from invitations. A formerly privileged draft reopens as private for a student.
- **Late responses:** closing New chat or New group does not trigger an unexpected redirect when a pending request finishes. An accepted server write is not represented as cancelled; a newly started draft is not erased by the old request’s completion.
- **Shared GlassSheet:** initial focus goes to the dialog without forcing the software keyboard open; Tab/Shift+Tab stay within the top modal; Escape closes one layer; focus returns to a connected opener, including the original Chats action after New chat → New group replacement. Higher-layer policy-style overlays take precedence over DOM order. No material/shader, push timing or drag-dismiss thresholds were changed.
- **Department popup:** Escape/hardware Back dismisses the popup first, not the enclosing group composer. Its delayed autofocus is cancelled on close.

### Deliberate fidelity boundaries

New group remains a **GlassSheet** under the locked composer invariant (`product-invariants.md` §2.3), despite the reference’s pushed New group screen. The field/list/selection grammar follows the prototype; its container is a documented exception. Invitees still receive invitations they may accept/decline; prototype wording suggesting silent direct addition is not copied. A private group may still be created before inviting members, preserving existing functionality.

### Verification and evidence

- New `npm run test:chat-composition`, wired into CI, passes **15 scenario subtests** (16 TAP tests including the enclosing test) against an isolated HTTP double. Scenario details are in `tests/chat-composition-browser.test.mjs`.
- Coverage includes grouping, Tab wrapping/focus restoration, replacement-sheet focus, empty-directory navigation, offline/server-error retry, cached offline DM access, dismissed pending DM, remote selected members through reload and actual invitation payloads, unavailable-member recovery, admin department/level creation, downgraded drafts, pending-group completion/newer-draft preservation, 320px dark XL and 1280px geometry, higher-layer modal precedence, and nested picker behavior with normal and reduced motion.
- Existing Chats regression checks still cover new group → syncing placeholder → real thread → Back, offline drafts, selection clearing after success and hardware Back. Selection assertions now use `aria-pressed` scoped to the available-member list, so removable chips cannot accidentally satisfy them.
- Rechecked lint, production build/bundle budget, prototype alignment, Chats list, touch targets, reduced motion, palette, launch scope, Connect Card, design guards, auth layout, primitives, Create doors, modal semantics and phase-7 motion/type guards. Full backend/RLS/native-device testing was not performed.
- Production build with placeholder, non-production configuration: **174.9 KB first-load JavaScript**, **30.1 KB CSS**, under budget. No production database, deployment or connected service was changed.
- Actual signed-in app captures with synthetic data were generated at 393×852 in both themes under ignored `qa-tour/reference/pass2/`. Saved review images: [New chat comparison](ui-ux-comparison/pass2/new-chat-comparison.jpg), [New group comparison](ui-ux-comparison/pass2/new-group-comparison.jpg), [dark New chat](ui-ux-comparison/pass2/new-chat-dark.jpg), [dark New group](ui-ux-comparison/pass2/new-group-dark.jpg); additional fixture captures cover narrow dark XL and wide layouts. These are visual review evidence, not pixel-diff certification.

**Status:** the composition sub-pass is implemented. The broader navigation pass is still partial; the shared push stack, every Create door, all media/permission flows and native keyboard geometry have not been exhaustively re-audited.

## Remaining implementation sequence

Each pass must extend the scenario ledger, compare real reachable states to the reference and rerun relevant regressions. “Captured” does not mean all outgoing actions were tested.

1. **Navigation + composition:** shared large/collapsed headers, push/sheet transitions, edge-back and swipe-dismiss, New chat/group, Create doors and drafts. Check normal/reduced motion and focus/scroll restoration. Preserve native permission behavior and failure paths.
2. **Chat detail:** wallpaper decision, message spacing/bubbles, composer/keyboard/safe-area, attachment tray, selected-message reactions/menu, replies/forwarding, profile/group info, media, offline/send/retry and long text. Do not invent calls/read receipts or remove authorization checks.
3. **Pulse detail + media:** post detail, reply/quote/repost semantics, poll states, saved/report/block/delete, Moment viewer, official/event interleaving and audience choices.
4. **Campus + Library lifecycle:** notices, directory, timetable, GPA, calendar, events, resource upload/review/preview/download/offline/error/empty states; progressive disclosure must not obscure required controls.
5. **Explore + Profile + Settings:** directory-to-profile-to-chat, Connect Card preservation, appearance/accessibility/privacy/security/notifications/legal, loading/retry/offline and role variants.
6. **Entry + complete scenario sweep:** welcome/sign-in/signup/proof/recovery, cancellation/back/resume and errors, light/dark/XL/increased contrast/reduced transparency/reduced motion at narrow/wide sizes. Separately report native-device-only verification gaps.

### New group navigation decision

Resolved in Pass 2: preserve the locked **GlassSheet** container while aligning its content and interactions. This is an explicit prototype exception, not an unimplemented push mislabeled as complete. The browser suites cover drafts, offline feedback, member restoration, creation → real thread and Back. A future container change would need a deliberate invariant revision and fresh transition/draft tests.

## Pass 3 — thread, composer, attachment grid and message actions (2026-12-10)

Implemented a focused thread pass against Original A `a-13`–`a-15`, `a-20` and `a-21`. These destinations remain **partially covered**, not certified across every outgoing action.

### Changes

- Replaced decorative doodles/tails with the reference's restrained green/gold radial wash and 20px rounded bubbles. Preserved accessible outgoing contrast, real sender profiles, delivery state, date separators and backend message data.
- The composer now uses a 44px-minimum multiline textarea, capped at the smaller of 144px or a quarter of the window. Enter sends, Shift+Enter inserts a line, and unfinished IME composition does not submit. Photo, attachment and send/voice controls retain 44px targets. Camera/file clicks remain synchronous native-input activations.
- Added bounded session-only **account + chat** text drafts, restored on conversation return/reload. Editing has its own buffer; cancel/save leaves an unsent ordinary message intact. Failed sends restore an empty originating draft without overwriting newer text. Navigation guards prevent delayed sends/edits from changing another thread's composer. Auth cleanup now removes chat/group session drafts while retaining appearance preferences; unmounted draft setters ignore late completion.
- Replaced the vertical attachment popover with the prototype's three-column icon grid in the shared GlassSheet. Group conversations expose Poll; DMs do not. **Event remains a real supported action instead of copying the reference's simulated Location.** No location-sharing capability is implied.
- Grouped message actions with trailing glyphs, readable previews, permission-aware edit/delete/pin and horizontally scrollable 44px reactions. Keyboard users can open message actions with Enter or Shift+F10; a focus handler keeps each reaction fully visible at 320px/XL. Copy/save/forward/report remain real actions rather than prototype demonstrations.
- Fixed an existing forwarding failure path: an unsuccessful write no longer shows “Forwarded.” The error remains in the forwarding sheet for retry, and a late response cannot change a dismissed/replaced sheet's status.
- Removed hard small-screen minimum widths from attachment/poll cards; their many content/native-media variants still need expanded visual scenario coverage.

### Intentional differences and limits

The reference shows a floating context menu over a heavily blurred thread. The product retains its shared, accessible **bottom sheet**, with focus containment, Escape/Back and glass-performance fallbacks, while matching grouped rows and the reaction strip. Header controls retain real peer information/actions rather than a simulated iPhone status bar or device frame. System emoji rendering follows the device: this Linux capture environment lacks some emoji glyphs (also visible in the reference captures); this is not evidence of native iOS emoji appearance.

The session draft is text-only: no attachment payloads, reply-author IDs or an offline message outbox were added. A failed draft is restored only when its originating slot is empty; newer text is never silently replaced. Real-device keyboard/camera permission geometry, uploads, realtime delivery, call behavior, all media variants, blocked/offline/pending permutations, report submission, exhaustive long-press/swipe behavior and all thread-info controls are **not** fully certified by this pass.

### Verification and evidence

All checks below passed against the final code of this pass, with synthetic HTTP fixtures and **no production writes/deployment**:

- `test:chat-thread`: **13 scenario subtests / 14 TAP tests**, mounting the actual signed-in app. Covers light 393px, dark 320px/XL and desktop 1280px geometry, growing composer, reaction focus scrolling, IME/Enter/multiline, send/retry/reply, separate drafts/reload, account-key isolation/auth cleanup, edit/cancel/save, delayed send/edit navigation, forward failure/retry/success, ownership/edit-window actions, reaction/save RPCs, delete cancel/confirmation, file/camera chooser activation and group Poll handoff.
- Regressions: Chats list **12** scenarios, chat composition **15** scenarios, prototype alignment **10** scenarios, touch targets **4 TAP**, reduced motion **2**.
- Lint/types/functions and performance/type/emoji/44px/select/hook guards; palette **17**, primitives **7**, Phase 7 **7**, launch scope **13**, Connect card **4**, design guards **4**, modal semantics **1**, Liquid Glass **8**, Create doors **7**.
- Production build with placeholder, non-production configuration and bundle budget: **174.9 KB first-load JavaScript**, **29.6 KB stylesheet** (budget script units), under the 200/40 KB limits. Existing ineffective dynamic-import warning remains non-blocking; this is not deployed-backend verification.
- `git diff --check` clean. Thread suite added to package scripts and CI alongside existing composition checks.

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium npm run test:chat-thread
# Optional reproducible captures (ignored scratch output):
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_THREAD_DIR=qa-tour/reference/pass3 npm run test:chat-thread
```

Visual evidence, reviewed against the immutable prototype captures (not a pixel-diff certification):

- [Thread comparison](ui-ux-comparison/pass3/thread-comparison.jpg)
- [Attachment comparison](ui-ux-comparison/pass3/attach-comparison.jpg)
- [Message-actions comparison](ui-ux-comparison/pass3/actions-comparison.jpg)
- [320px dark / XL thread](ui-ux-comparison/pass3/thread-320-dark-xl-idle.jpg), [attachments](ui-ux-comparison/pass3/attach-320-dark-xl.jpg), [message actions](ui-ux-comparison/pass3/message-actions-320-dark-xl.jpg)
- [Desktop thread](ui-ux-comparison/pass3/thread-1280-idle.jpg)

## Pass 4 — chat-info overview, media navigation and thread options (2026-12-10)

Focused implementation against Original A **a-17** and its outgoing chat controls. The destination is partially covered; it is not an exhaustive member/media/admin/call audit.

### Implemented

- Replaced the default Members / Media / Settings tab bar with the reference's **Info overview**: class/group identity, compact Search/Mute capsules, horizontal shared-photo previews, grouped Starred messages / Notifications / Privacy, and the real member list. Conversation settings remains an explicit extra row so pin/archive/room restrictions stay discoverable.
- The media count/previews use actual items in loaded message history, not the reference's fixed “12,” gradient demo tiles or invented people. Photos open the existing image preview; voice notes/documents/links remain available through the full media hub. Empty content is described honestly.
- Media and settings now open subordinate views with a clear heading and a Back affordance. Escape or Android Back first returns to the overview, restores the section opener/overview scroll, and only then closes info. On desktop the existing responsive drawer remains; mobile uses its full-height presentation. This pass does not add a second independent route stack or claim native UIKit transitions.
- Portaled info and image previews out of potentially transformed ancestors. Added top-modal focus containment/restoration and scoped Escape to info, contact info and image previews. A nested contact/image closes without dismissing the info screen below it.
- Added member-refresh status, failure feedback and Retry. Searching a larger member list now displays a genuine no-results message rather than an empty group container. Existing member identity/ID-number visibility rules are unchanged.
- Pending mute/pin controls are disabled; mute errors are visible inside info and optimistic state rolls back. Pin errors are also surfaced in info. Member DM requests are guarded against late navigation after the drawer closes or the conversation changes; only one member-message action is enabled at a time.
- Conversation options now use the shared inset grouped list rather than separate rounded rows. Search, info, mute/pin, archive and applicable role/DM actions keep their existing implementations.

### Preserved decisions / unverified areas

Class/campus rooms still cannot be left: the real action offers mute instead. No fake leave/report success or simulated encryption was introduced. Privacy copy describes room access without claiming end-to-end encryption. Member IDs remain role-gated; browser assertions check that another student's ID is absent.

The reference's fake media count and demo tiles are deliberately not copied. The overview retains an additional settings entry and an explicit media-detail destination, rather than packing all voice/document/link controls into the overview. The Info visual comparison uses actual production components with synthetic HTTP data and SVG image attachments, not a live account.

Downloads/signed storage failures, voice playback, large-history pagination, exhaustive role/offline/realtime permutations, contact profile moderation/block/call actions, native keyboard/safe-area behavior and optical/motion parity still require further work. The direct-chat contact-info **accessibility** path is tested; its complete visual and action parity is not claimed. Existing global reduced-motion/44px guards passed, but are not substitutes for on-device interaction checks.

### Verification

- `test:chat-info`: **13 scenario subtests / 14 TAP tests**, all passing against the actual signed-in app. Covers populated overview at 393px/light, 320px/dark/XL and 1280px, rendered 44px control geometry, no page overflow, tab confinement/restored focus, nested media/settings Back/Escape, photo preview layering, honest empty states, locked room semantics, pending mute/pin + mute failure rollback, member loading/error/retry/search, nested profile focus, identifier privacy, delayed member-DM cancellation/success, direct-chat contact-info focus/draft preservation, info → archive → Chats, real link → message and search/menu handoffs.
- Regressions: thread **13** scenarios, Chats list **12**, composition **15**, prototype alignment **10**, reduced motion **2**, touch targets **4 TAP**; all passed.
- Lint/types/functions/performance/type/emoji/44px/select/hook guards; palette **17**, primitives **7**, Phase 7 **7**, Liquid Glass **8**, Create doors **7**, modal semantics **1**, design guards **4**, launch scope **13**, Connect card **4**; all passed.
- Placeholder-config production build and budget passed: **174.9 KB first-load JS**, **29.5 KB stylesheet** (budget-script units). Existing ineffective dynamic-import warning remains non-blocking. `git diff --check` clean. No production writes, deployment, commits or connected-app calls.
- New suite is included in package scripts and CI.

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium npm run test:chat-info
# Optional synthetic visual evidence:
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_INFO_DIR=qa-tour/reference/pass4 npm run test:chat-info
```

Visuals reviewed (not a pixel-diff certification): [Info comparison](ui-ux-comparison/pass4/group-info-comparison.jpg), [320px dark/XL](ui-ux-comparison/pass4/group-info-320-dark-xl.jpg), [members](ui-ux-comparison/pass4/group-members-393.jpg), [desktop drawer](ui-ux-comparison/pass4/group-info-1280.jpg), [media empty state](ui-ux-comparison/pass4/group-media-empty.jpg), [settings](ui-ux-comparison/pass4/group-settings.jpg), [member retry](ui-ux-comparison/pass4/group-members-error.jpg), [conversation options](ui-ux-comparison/pass4/conversation-options.jpg).

## Pass 5 — Campus readability and notice board → reading screen (2026-12-10)

Focused work against Original A **a-03**, **a-22** and **a-23**. These destinations remain partially covered; this is not completion of Campus tools, publishing, moderation, delivery, uploads or every notice action.

### Implemented

- Converted the notice board from expanded action-heavy cards/masonry into a single readable column of rounded summary cards: audience/time, known acknowledgement state, serif headline and a two-line excerpt. Each card is one accessible button opening the full notice. Search stays first; filters are individual 44px-minimum capsules in one horizontal strip with roving Arrow/Home/End navigation and focus reveal. Pending/rejected visibility still follows author/reviewer permissions.
- Added a portaled **full-height Notice reading screen**, not a bottom sheet: glass Back header, 30px serif headline (scales with text size), author identity/role, complete text, real optional photo/PDF and a prominent green acknowledgement action. Existing copy, reviewer receipts/review and authorized delete controls remain available in detail. The board stays mounted underneath so search/filter/scroll and opener focus survive Back/Escape/Android Back. Delete confirmation is cancelled before the reading screen closes.
- Acknowledgement status is no longer guessed: failed/unknown receipt loading does not show an unacknowledged dot. Detail exposes status Retry; pending writes disable acknowledgement controls; errors stay retryable; the resulting state updates that notice's board summary. Previously confirmed local acknowledgements survive stale state refreshes. Receipt state/names are reset across account changes, with account guards for late receipt/acknowledgement responses.
- Campus keeps its existing prototype-style hero, timeline and toolkit. Renamed the entry to **Notice board**, allowed hero actions/venue and narrow-screen timeline text to wrap, and moved times below descriptions on small screens rather than squeezing/truncating the class identity.
- Removed Campus's arbitrary class-chat fallback: a class action now requires a room in the student's department and applicable level. Another department's room or a random club is not silently substituted. Session-local class check-in remains explicitly **not official attendance**.

### Verification and evidence limitations

`test:campus-notices` mounts the **production CampusView, AnnouncementsView and reading screen in a dedicated component fixture**, with synthetic identities/schedules/notices and an isolated HTTP double for receipt RPCs. Campus routing callbacks and the fixture board header are scaffolding, not proof of the complete signed-in shell route/deep-link chain. The new fixture is not a product route and ships no synthetic notice data in the application.

- **12 scenario subtests / 13 TAP tests passed:** Campus/board/detail at light 393px, dark 320px/XL and desktop 1280px; no page overflow; summary excerpt clamp; 30px/scaled reading title; rendered detail-button 44px targets; focus trapping/restoration; keyboard filter selection; search/no-results/clear; preserved board context through Android Back; real acknowledgement failure/retry/success and duplicate-send guard; delayed response isolation while another notice is open; real PDF-link reachability; failed receipt status/retry without fake unread state; own/foreign pending visibility; unauthorized publish absence; own-delete cancel priority; reviewer receipt names and approve/decline reachability; toolkit callbacks; matching/nonmatching class-chat behavior; explicitly session-local check-in; schedule loading/error/retry and empty notice board.
- Regressions passed: chat info **13** scenarios, chat thread **13**, Chats list **12**, composition **15**, prototype alignment **10**, reduced motion **2**, touch targets **4 TAP**.
- Lint/app+functions types/performance/type/emoji/44px/select/hook guards; palette **17**, primitives **7**, Phase 7 **7**, Liquid Glass **8**, Create doors **7**, launch scope **13**, Connect card **4**, modal semantics **1**, design guards **4** all passed. Final production build with placeholder non-production configuration and budget check passed: **174.9 KB first-load JS**, **29.6 KB CSS** (budget-script units); existing ineffective dynamic-import warning remains non-blocking. `git diff --check` clean.
- The new suite is in package scripts and CI. No production writes, deployment, commits or connected-app calls.

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium npm run test:campus-notices
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_CAMPUS_DIR=qa-tour/reference/pass5 npm run test:campus-notices
```

Not yet certified: live shell/deep-link routing to a populated notice detail, complete publishing/upload success/error/draft flow, moderation and deletion write outcomes, signed attachment/network failures, clipboard/device share, all role/expiry/offline/realtime permutations, native gesture transitions and device keyboard/safe-area behavior. Unlike the reference, acknowledgement is a real one-way receipt, not a demo toggle; no fake “reminder queued” or delivery/read percentages were introduced. This pass adds no new native push animation/history stack and makes no Liquid Glass optical parity claim.

Reviewed comparisons (different synthetic content, not pixel-diff certification): [Campus](ui-ux-comparison/pass5/campus-comparison.jpg), [notice board](ui-ux-comparison/pass5/notice-board-comparison.jpg), [notice detail](ui-ux-comparison/pass5/notice-detail-comparison.jpg). Supplemental [320px dark/XL Campus](ui-ux-comparison/pass5/campus-320-dark-xl.jpg), [board](ui-ux-comparison/pass5/notices-320-dark-xl.jpg), [reading screen](ui-ux-comparison/pass5/notice-detail-320-dark-xl.jpg), [PDF detail](ui-ux-comparison/pass5/notice-with-pdf.jpg) and [desktop board](ui-ux-comparison/pass5/notices-1280.jpg).

## Pass 6 — timetable and add-to-schedule (2026-12-10)

Focused work against Original A **a-24** and **a-31**, with a bounded shared Calendar regression against **a-26**. This does not complete every Calendar action or the complete signed-in route chain.

### Implemented

- Preserved the prototype-style weekday selector, solid timeline cards, current-class marker and pill actions. Class titles, full venues/author identity and times now wrap rather than compete for a narrow row. Export/edit/delete actions stay together when the action row wraps.
- Added shared segmented-control roving tab stops, Arrow/Home/End selection and focus reveal. Shared sheet headings can wrap instead of ellipsizing at large text sizes.
- Reworked the actual add/edit sheet with **header Save**, a pinned **Cancel**, grouped identity and date/time fields, responsive type controls and a scrollable form. Date, end time, entry type, department/level and notes remain real inputs rather than copying the prototype's simplified/fake controls. Personal entries remain add/delete only; no unsupported personal-update endpoint was invented.
- Pending saves disable the form and Cancel, reject duplicate submission/reopening and retain the sheet through Escape/Android Back until success/failure. Errors preserve input for retry. Current permission/author checks also run at department save time, preventing a stale composer after a role downgrade; services/database policies remain authoritative and unchanged.
- Corrected the free-day shortcut to use the selected weekday, and select the saved entry's weekday after a successful weekday save. Preserved the existing ±35-day deduped weekday timetable projection. The “Now”/done state now requires the entry's actual date to be today, not merely the same weekday.
- Class chat requires a department room matching the student's department and applicable level; no unrelated room fallback. Renamed the local-only reminder toggle to **Mark class / Marked** with an explicit explanation that it schedules **no notification**. Existing device-local marks persist. ICS export is still available, now with visible export-failure feedback; no alarm or push delivery is implied.
- Failed schedule loading no longer also announces a free/empty day. Retry remains available; no new loading contract was added to this view.

### Verification and limitations

`test:timetable` mounts **production CalendarView** inside a dedicated component fixture. The fixture supplies synthetic user/events/header/routing callbacks and intercepts actual personal-schedule RPC and department `events` requests, then reflects personal-entry changes. These are not live Supabase writes, complete signed-in shell verification, authorization/RLS proof, or physical-device tests.

- **14 scenario subtests / 15 TAP tests passed:** timetable/sheet geometry at light 393px, dark 320px/XL and desktop 1280px; no page overflow; rendered type-control 44px dimensions and same-row entry action geometry; selected weekday/roving keyboard; Escape/Android Back/focus restoration; correct free-day date; true-date Now; local marks across reload; invalid time/no request; personal RPC failure/retry/payload/refresh; pending-save duplicate/dismiss/reopen guards; department creation/edit payload and nested picker Escape; author-boundary edit/delete absence; edit cancellation; stale role downgrade; personal deletion cancel/failure/retry; unrelated-chat absence; schedule-error retry without false free day; Calendar date selection/personal exam creation; actual downloaded ICS content without `VALARM` and visible export error.
- Shared regressions passed: Campus/notices **12** scenarios, chat info **13**, chat thread **13**, composition **15**, Chats list **12**, prototype alignment **10**, reduced motion **2**, touch targets **4 TAP**. One regression command used the nonexistent shorthand `test:prototype`; it stopped **after** the preceding suites passed. The correct `test:prototype-alignment`, reduced-motion and touch-target suites were run separately and passed.
- Lint/app+functions types/performance/type/emoji/44px/select/hook guards; palette **17**, primitives **7**, Phase 7 **7**, Liquid Glass **8**, Create doors **7**, modal semantics **1**, design guards **4**, schedule utilities **5** all passed. Production build with placeholder configuration and budget passed: **174.9 KB first-load JS**, **29.6 KB CSS** (budget-script units). Existing ineffective dynamic-import warning remains non-blocking. `git diff --check` clean.
- New suite is in package scripts and CI. No production writes, deployment, commits or connected-app calls.

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium npm run test:timetable
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_TIMETABLE_DIR=qa-tour/reference/pass6 npm run test:timetable
```

Not yet certified: signed-in shell Campus → timetable/calendar → composer → live refresh chain, all Calendar RSVP/month/pagination paths, successful department-delete reflection, all roles/department/level combinations, account switches/unmount during writes, offline/realtime conflicts, long-history behavior, physical keyboards/date-time pickers, swipe-dismiss and device-calendar import/notification delivery. Saving cannot be cancelled once submitted; this guard is intentional, not server-request cancellation. Glass/motion remains the existing accessible web treatment, not native optical parity.

Reviewed comparisons (different synthetic content and fixture header, not pixel-diff certification): [Timetable](ui-ux-comparison/pass6/timetable-comparison.jpg), [Add to schedule](ui-ux-comparison/pass6/add-schedule-comparison.jpg). Supplemental [320px dark/XL timetable](ui-ux-comparison/pass6/timetable-320-dark-xl.jpg), [320px dark/XL sheet](ui-ux-comparison/pass6/add-schedule-320-dark-xl.jpg), [desktop timetable](ui-ux-comparison/pass6/timetable-1280.jpg), [desktop sheet](ui-ux-comparison/pass6/add-schedule-1280.jpg), [personal Calendar entry](ui-ux-comparison/pass6/calendar-personal-entry.jpg).

## Large batch 1 of 5 — Campus tools (2026-12-10)

Following the user's request to stop delivering one small pass at a time, this batch groups **GPA calculator, study partners, Focus room, Library lifecycle and Calendar interactions**. The plan remains four feature batches plus one final integration/regression batch. Batch 1's implementation and fixture verification are complete; that is not exhaustive live/native certification of these tools.

### Changes across the five tools

| Tool | Implemented / corrected | Prototype differences intentionally retained |
| --- | --- | --- |
| GPA calculator, a-27 | Responsive 44px A–F grade controls with roving Arrow/Home/End; accessible numeric labels/invalid states and target selection; account-keyed draft/hydration isolation; loading prevents editing; failed initial device migration no longer claims success; debounced save status and explicit retry; reset/roll-to-prior require confirmation; visible clipboard failure | Real 5-point scale including E, prior standing and target planning retained. New-course 3-unit/A planning defaults are prominently disclosed, not claimed as recorded results. No seeded demo GPA. |
| Study partners, a-28 | Narrow match rows prioritize readable identity; course count replaces fake availability badge; missing study spot no longer guessed as Library; public-profile disclosure; labelled inputs; pending saves freeze inputs; typed course survives failure; normalized max-eight courses; roving scope tabs; serialized DM open with late-response/unmount/account guard | Editable course/spot form and explicit Save retained instead of a demo-only Add chip. No fabricated availability or online presence; no new backend matching rules. |
| Focus room, a-29 | Correct progress proportion for mode duration (not always 25 minutes); full-screen focus trapping and top-layer Escape; course-picker sheet above screen; responsive mode/stats controls; unfinished-session leave confirmation; clears obsolete leave prompt on completion; best-effort wake-lock release tracking; completion notice guarded after unmount | No fake co-studying avatars/microphone action. Real course picker, 25/50/45-minute modes, device-local totals and honest account-sync status retained. |
| Library, a-25 | Pinned upload Cancel; disables form during write and rejects reopening; offline-read errors are visible; download guard; preview opener stays focusable during cached read, restoring focus on exit; file preview gains body lock/focus confinement/Android Back/top-layer Escape/wrapping header and image-error feedback; repository errors are announced | Real validation, file selection, presign → PUT → metadata write, approval queue and account-scoped offline files retained. No pretend upload/download success. |
| Calendar, a-26 | Day-card title/venue wrap above actions on mobile; RSVP globally guarded while pending and errors announced; small-screen month card widens to avoid overlapping 44px date targets | Real dates, RSVP state and older-entry pagination remain, rather than fixed demo entries. Existing scheduling/services/permissions unchanged. |

### Verification

New `test:campus-tools`: **30 scenario subtests / 31 TAP tests passed**, using **production components in a synthetic component fixture**:

- All five tools at **393px light**, **320px dark/XL text**, and **1280px desktop**; no document overflow. Real grade-target dimensions, non-overlapping calendar date targets, and actionable nested course-picker layering checked.
- GPA: actual 4.60 → 1.60 weighted calculation after grade change; keyboard grades; unit floor; save/reload; reset cancel/confirm; rollover cancel/confirm and resulting units/CGPA; injected save/migration failure/retry; blocked hydration edits; account-local draft isolation; target controls/invalid prior CGPA; clipboard failure feedback.
- Partners: normalized course write plus spot; failed pending-course draft preserved; input lock while saving; duplicate/max-eight/remove; roving filters and real role/department filtering; DM failure/retry/global busy guard and no late navigation after unmount; loading/error/retry/empty states.
- Focus: nested picker selection/Escape; trapped Tab; 50-minute mode at the 25-minute midpoint (ring proportion); pause/time stability/reset; leave Stay/Escape/Back/confirm without completion; one 25-minute completion and one activity RPC under clock advancement; honest failed account sync.
- Library: actual browser IndexedDB offline save → offline text preview → actual downloaded file-content assertion → Back/restored opener → remove cancel/confirm → offline gating. File-required validation, synthetic presign failure, preserved form, real presign/PUT/resource metadata flow, pending upload Escape/Back protection, approval-queue outcome, and explicit Cancel.
- Calendar: next/previous month, selected date, actual RSVP RPC failure/retry/pending guard/un-RSVP, and older-page callback.

The fixture navigation/header/callbacks are scaffolding, not proof of the signed-in shell route graph. HTTP endpoints are intercepted locally; offline tests use small synthetic text files. The upload test exercises the real public-media router through a synthetic presign and PUT, **not a production B2/Supabase upload or auth/RLS audit**. No backend service/security rule or product flag was weakened to make a test pass.

Shared regressions passed: timetable **14** scenarios, prototype alignment **10**, Campus/notices **12**, chat info **13**, chat thread **13**, composition **15**, Chats list **12**, reduced motion **2**, touch targets **4 TAP**. Lint/app+functions types/performance/type/emoji/44px/select/hook guards passed. Foundation suites: palette **17**, primitives **7**, Phase 7 **7**, Liquid Glass **8**, Create doors **7**, modal semantics **1**, design guards **4**; storage routing guard suite, Focus utilities **9**, offline Library utilities **7**, GPA normalization **3**, schedule utilities **5** passed. Production build with placeholder configuration/budget passed: **174.9 KB first-load JS**, **29.7 KB CSS** (budget-script units); existing ineffective dynamic-import warning remains non-blocking. `git diff --check` clean. New suite is in package scripts and CI. No production writes, deployment, commits or connected-app calls.

### Test-driven repairs and remaining boundaries

- The first preview focus test exposed the disabled asynchronous opener: disabling it before cached data arrived lost the eventual dialog's return target. The opener now remains focusable with `aria-disabled`; the handler guards repeat opens.
- Initial upload fixture incorrectly assumed direct Supabase Storage; the real resource service routes via the public-media presign/PUT adapter. Corrected the fixture to exercise that path; did not bypass the router or change upload policy.
- Added a non-overlap assertion for 44px Calendar date targets, not merely an overflow/size check. The narrow month card now expands within the viewport rather than allowing adjacent hit areas to overlap.
- Remaining: complete signed-in Campus route/handoff/live-refresh chain; native keyboard/date-time/file picker, wake lock, haptics, notification delivery and real OS/background behavior; real storage/auth/quota/network files; Library delete/review, PDFs/images/large documents and every offline conflict; successful account streak refresh; full search/profile/moderation/role permutations; multi-device/concurrent and out-of-order GPA writes, all account switches while writes are in flight, cross-tab state conflicts and exhaustive unmount/download races. No claim of full pixel/motion/native parity.

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium npm run test:campus-tools
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_TOOLS_DIR=qa-tour/reference/batch1 npm run test:campus-tools
```

**Ledger after this batch:** **20 / 71** destinations have implementation or bounded regression coverage, **51** remain baseline-reviewed only. Five tools were handled together; Library and Calendar were already among the 17 worked destinations, so this adds three new destinations instead of inflating the count by five. Every worked destination still has explicit gaps. **Four planned batches remain** (three feature batches plus final integration/regression), subject to genuine blockers.

Evidence: [batch review](ui-ux-comparison/batch1/campus-tools-review.md), [Focus comparison](ui-ux-comparison/batch1/focus-comparison.jpg), [GPA comparison](ui-ux-comparison/batch1/gpa-comparison.jpg), [partners comparison](ui-ux-comparison/batch1/partners-comparison.jpg). These compare different synthetic content and fixture chrome, not pixel-diff-certified native app screens.

## Large batch 2 of 5 — Explore & discovery (2026-12-10)

Grouped **Explore People, faculty/role/level Filters, pushed Search, Create handoffs and launch-safe Market/Rides previews**. Implementation and bounded browser acceptance complete; not exhaustive native/live or pixel parity.

- Explore search copy is truthful; narrow rows/preview text wrap; explicit preview return to People; header Filters is scoped to People and stale open state closes on preview handoff.
- Level-only filtering now signals activity; removable level/role chips, immediate-apply disclosure and empty reset. Remote People search has visible failure/retry and clears stale results on query/account changes.
- Search is account-keyed; history normalization/case-insensitive dedupe/length cap/persistent clear; real Campus highlights replace fake trends; scope explicitly says currently loaded data. Pending/anonymous/expired and other-department restricted posts stay out; wrapped results preserve real callbacks.
- Search DM liveness/selection guards prevent cancelled late navigation; shared profile completion guards prevent an old response closing a new contact; errors are announced. Existing service/server rules are unchanged.
- Create keeps all 13 actions, adds truthful preview hints, wrapping labels and 3/4-column responsive grid, focus-trapped restricted-action alert with top-layer Back/Escape, and synchronous duplicate-pick prevention. Actual downstream composers are not certified merely by callback tests.
- Ask-class no longer falls back to an unrelated department/level room. Matching requires a nonempty department. No-match still returns to Explore.
- **Market and Rides flags remain false.** Their previews are verified, not their disabled listing/detail/selling/request flows. Those are explicitly marked deferred in the ledger.

### Verification and evidence

New `test:explore-discovery`: **26 scenario subtests / 27 TAP tests passed**. Production component fixtures at 393px light, 320px dark/125% text and 1280px desktop; filter targets/focus/clear/reset/zero results; loading/error/remote retry/stale query; all 13 Create action callbacks and both locked explanations; nested Back/Escape/Tab and double-pick; Search recent normalization/account isolation/clear and four result types; DM failure/retry/cancellation/new-profile race; two real signed-in shell routes backed by synthetic HTTP. Deferred tables receive no requests in these tests. No production writes, deployment or connected-app operations.

Shared browser regressions: Campus tools 30 scenarios, chat composition 15, prototype alignment 10, reduced motion 2, touch targets 4 TAP, chat info 13. Static: Create doors 7, launch scope 13, palette 17, primitives 7, Phase 7 7, modal semantics 1, audience/core permissions/Back 36 TAP. Lint/types/functions/design guards passed. Final placeholder-config build/budget: **174.9 KB first-load JS / 29.7 KB CSS**; existing dynamic-import warning non-blocking. `git diff --check` clean. Suite is wired into package scripts/CI.

[Detailed review and remaining scenarios](ui-ux-comparison/batch2/explore-discovery-review.md) · [Explore pair](ui-ux-comparison/batch2/explore-comparison.jpg) · [Filters pair](ui-ux-comparison/batch2/filters-comparison.jpg) · [Create pair](ui-ux-comparison/batch2/create-comparison.jpg) · [Search pair](ui-ux-comparison/batch2/search-comparison.jpg).

Pairs use the manifest's actual files: a-04 Explore, a-12 Search results, a-38 Filters, a-39 Create, a-34 Market, a-36 Rides. Component fixture chrome/content differs; signed-shell captures also use synthetic HTTP. No pixel-diff/motion/device certification. Full profile/account/role/block/privacy permutations, downstream composer/result-detail shell chains, live pagination/realtime/auth/RLS, native keyboard/media/permissions and exhaustive account/inflight races remain.

**Ledger after batch 2:** **25 live destinations partially worked + 2 verified preview replacements + 3 launch-deferred baseline destinations + 41 other baseline-only = 71**. Thus 27 have bounded work/preview evidence and 44 do not; previews are never counted as live Market/Rides implementation. Deferred: a-35 listing detail, a-37 ride request, a-45 selling. Three planned batches remain: People/accounts, remaining interactions, integration/regression.

## Large batch 3 of 5 — People, profiles & accounts (2026-12-10)

Grouped **member/lecturer contacts, own Profile/Edit/photo, Settings and all nine settings subpages**. Implementation and bounded browser acceptance complete, not exhaustive public-profile, live account-security or native-device parity.

- **Own profile:** account-keyed state; independent Posts/Moments failure handling; genuine stats and rotating-card signature retained; sharing errors no longer silently swallowed; wrapping labels. No fabricated public activity or connection counts.
- **Edit/photo:** drafts survive same-account background refresh; synchronous duplicate-save guards; pending field/handoff freeze; account/unmount callback guards; narrow name/ID rows stack; public study-data disclosure. Partial save failures explicitly acknowledge earlier writes may have succeeded. Photo/preset processing share one lock; safe local format/size/decode errors; documented JPEG/PNG/WebP 20 MB input cap and 512px crop; existing media router and final-size limit retained.
- **Contacts:** real bio and circular avatar; readable study fields; ID/phone privacy preserved; body lock/Back/focus; account/target-keyed async state; block failure/retry and blocked/suspended Message gating. Contact sheet intentionally replaces the prototype's fictional public Posts/Connect route; no fake public counts or backend permissions change.
- **Settings:** account-keyed preferences/dialogs/secrets; readable narrow root; labelled focus-trapped, scrollable password/deletion/sign-out dialogs with top-layer Escape/Back and password clearing; explicit local/global sign-out confirmation. Pending sensitive mutations consume Back and freeze inputs; synchronous duplicate-submit locks.
- **Notifications/security:** failed preference read has retry; writes/push operations serialize; failed saves do not claim changed values; recovery RPC failure is unknown/retry; new recovery address stays pending until verified. Existing password verification, Turnstile, server reauth, fixed privacy, unfinished languages/2FA and independence disclosure preserved; no fake biometric/device/reminder/privacy controls.
- **Storage/saved/blocked:** announced failure/retry and resolved local updates; separate saved Open/Unstar controls remove nested buttons and accidental repeat toggles; offline-clear errors surfaced; cache preserves precache; late data-export completion cannot initiate a download after Settings unmount. Real deletion refusal/manual fallback remains honest.

### Acceptance and evidence

New `test:people-accounts`: **55 scenario subtests / 56 TAP tests passed**. Twelve surfaces at 393px light, 320px dark/125% text and 1280px desktop; edit/profile/photo/role/secret isolation; failed saves/retries; independent activity failure; card flip/clipboard failure; notification read/write/quiet hours; password mismatch/server retry/pending freeze; recovery pending verification; deletion refusal/manual fallback/cancel; block/unblock and saved callbacks; Cache API and JSON download; member/staff door gating. Actual image decode/canvas compression → synthetic presign → JPEG PUT → profile metadata write tested. Real signed-in Profile → Edit → Settings → Appearance → Back uses synthetic HTTP and the real application shell.

Shared browser regressions passed: Explore discovery, chat info, Campus tools, reduced motion and touch targets. Static/unit: launch scope, modal semantics, connect card, display preferences, push preference sync/device state, Phase 7, core permissions, Back, recovery-email and password-reset. Lint/app+functions types/design guards passed. Placeholder-config production build/budget **174.9 KB first-load JS / 29.8 KB CSS**; existing ineffective dynamic-import warning remains non-blocking. `git diff --check` clean. Suite added to package scripts/CI. No production writes, deployment, commits or connected-app operations.

[Detailed review / 55 JPEGs / remaining scenarios](ui-ux-comparison/batch3/people-accounts-review.md) · [Profile pair](ui-ux-comparison/batch3/profile-comparison.jpg) · [Edit pair](ui-ux-comparison/batch3/edit-comparison.jpg) · [Settings pair](ui-ux-comparison/batch3/root-comparison.jpg) · [Security pair](ui-ux-comparison/batch3/security-comparison.jpg) · [Signed-shell Profile](ui-ux-comparison/batch3/signed-shell-profile.jpg).

Forty-two viewport captures and thirteen prototype comparisons use different synthetic data/chrome. Only two captures are the real signed-in shell; they are not production sessions. Full native keyboard/camera/gallery/share/push/email/deletion/sign-out behavior, all role/admin/block/RLS/privacy scenarios, complete account/inflight and multidevice conflicts, legal-sheet handoffs, live activity and real security-policy auditing remain. Separate profile writes are not atomic and already-sent requests are not cancelled by UI liveness guards.

**Ledger after batch 3:** **38 partially worked live destinations + 2 verified preview replacements + 3 launch-deferred baseline destinations + 28 other baseline-only = 71**. Thirteen additions: a-32/33 and a-46–56. Forty have bounded implementation/preview evidence, not forty completed screens. Market/Rides flags/deferred flows unchanged. **Two planned batches remain:** remaining interactions, then integration/regression, subject to inventory expansion.


## Large batch 4 of 5 — Remaining interactions (2026-12-10)

Grouped **feed/post details, replies, polls/whispers and composers, Moments/camera, notification inbox, staff notice/radar composers, verification queue/status, authentication regression and shared loading/offline/empty/error/boot states**. Bounded implementation/acceptance, not exhaustive click-graph or native/live-service certification.

- **Posts/feed:** full-width detail/reply surfaces; wrapping poll choices; account/post isolation; synchronous mutation locks; failed reply/publication drafts retained; real list/deep-link retry; transient failure distinct from removal. Stable reply-count callback prevents inline shell callback changes from triggering repeat fetches or parent updates inside a child state updater. Named/anonymous identities and audience/poll persistence preserved.
- **Moments/camera:** shared focus/Back/Escape/body lock; arrows do not hijack reply input; late profile read does not clear a draft; navigation-guarded DM handoff; visible media failure; account-local cosmetic seen/appreciation flags. Late camera permission releases tracks; cancellation/unmount stops timer/tracks and detaches completion callbacks so it does not publish. Video-only wording and stop-square corrected. No claim of real device-camera/audio/upload certification.
- **Notifications:** read badges wait for confirmed writes; failed mutation announced while link remains usable; serialized mark-all and invalidated older reads; UID/request generations; keyboard-accessible filter strip. Real push/realtime/multiclient consistency still needs service/device validation.
- **Staff/review/status:** notice publish/attachment locks and pending content/dismissal freeze; radar modal focus/scroll/Back/Escape with save/clear locks/current-role guard. Review rejection focus/Back and preserved failed reason; decisions serialize; result copy does not claim email delivery. UID-keyed status gate, stale-check cleanup and guarded sign-out error. Existing scope/access/proof rules remain authoritative; sequential writes are not atomic.
- **Shared/auth:** full-width sheet subtitle avoids five-line squeeze beside action buttons at large text sizes; shared branded/busy BootScreen replaces divergent initial/auth-chunk placeholders; assistive offline copy no longer promises an automatic outbox. Existing welcome/sign-in/forgot/signup wizard retained and recaptured, not a gratuitous redesign. Official faculty-room navigation and explicitly session-only class check-in audited through synthetic HTTP.

### Acceptance and evidence

New `test:remaining-interactions`: **66 scenario subtests / 67 TAP tests passed**. Sixteen surfaces at 393px light, 320px dark/125% type and 1280px desktop, with failure/retry, pending freeze, account isolation, serialized polls/publication identities, poll question/options persistence, notification read/link failures, rejection focus/Back, camera late-grant/cancel cleanup and shared state actions. Fixture added to package scripts/CI.

Shared final checks: chat-thread **14 scenarios / 15 TAP** including official room; signup/status gates **12 TAP**; sign-in/reset **9 TAP**; Campus/notice/check-in **12 scenarios / 13 TAP**; people/accounts **55 scenarios / 56 TAP** after shared-sheet change; touch targets **4**, reduced motion **2**. Authentication/proof/Turnstile, prototype alignment and launch-browser regressions also passed in this batch. Launch scope/modal semantics/Phase 7/poll/engagement checks, lint/app+functions types/design guards and `git diff --check` passed. Updated a stale haptic source assertion to recognize local sign-out scope/reset before confirmation. Placeholder-config production build passed; first-load **175.4 KB JS / 29.8 KB CSS**, below 192 KB internal JS alarm / 200 KB JS / 40 KB CSS budgets. Existing ineffective dynamic-import warning is non-blocking.

[Detailed review / visual comparisons / remaining scenarios](ui-ux-comparison/batch4/remaining-interactions-review.md) · [Post](ui-ux-comparison/batch4/post-comparison.jpg) · [Camera](ui-ux-comparison/batch4/camera-comparison.jpg) · [Notice composer](ui-ux-comparison/batch4/notice-composer-comparison.jpg) · [Verification](ui-ux-comparison/batch4/review-comparison.jpg).

Evidence: **67 viewport/state captures + 28 prototype pairs = 95 JPEGs**. Most are production-component fixtures; auth/gates/official-room captures use the real app with synthetic local HTTP. Camera uses a blank synthetic stream. Shared-state fixtures do not prove every tab's data lifecycle. No production writes, deployment, commits or connected-app operations.

**Ledger after batch 4:** **66 partially worked/audited live destinations + 2 verified preview replacements + 3 launch-deferred = 71**. Twenty-eight former baseline destinations now have bounded implementation or regression-audit evidence; this is not 66 completed screens and not an exhaustive outgoing-action inventory. Market/Rides and other launch restrictions remain unchanged.

**Next planned batch: integration/regression.** Audit cross-tab/pushed/deep-link/Back stacks, role/capability changes, remaining post report/share/repost/bookmark/options controls, context-specific data/offline/reconnect states, stale requests and shared presentation. Native keyboard/camera/gallery/share/push/email, live RLS/storage/broadcast/attendance and multidevice conflicts remain beyond desktop-fixture proof. Expand the scenario inventory as needed rather than declaring the entire application finished from destination counts.

## Large batch 5 of 5 — Integration / regression (2026-12-10)

Completed the **bounded planned integration batch**, not the entire application's click graph. Grouped cross-tab/pushed navigation, consumed links, actual-chat history Back, post action sheets, moderation retry/locks, local engagement consistency and offline/reconnect. No production writes, deployments, commits or connected-app operations.

- **Navigation:** post returns preserve Notifications, Profile and Settings Saved as well as Pulse/Search. Notification→post→inbox→owning-tab tested through the signed-in real shell; Saved opens the same bookmarked post with Back-to-Saved. Query/hash route cleanup retains unrelated URL/auth state; cold post/chat sign-in, Back and reload checked. Browser-history departure closes the actual active conversation first.
- **Sharing / local state:** clipboard/system-share/chat failures appear inside Share with retry; native cancellation is silent. Immediate operation lock, pending control/dismissal freeze, UID/payload/request liveness and retained closing animation. Feed/detail/share bookmark and reshare state sync; account switch and quota refusal handled honestly. Removed fabricated repost tally/distribution claim: reshare marks and bookmarks are account-scoped device state; Share sends actual messages/links.
- **Report / options:** retained reason and in-sheet failed-report retry; frozen reason/Cancel/Back while pending; confirmed Reported state. Delete/reveal permission/duplicate/liveness guards and in-sheet errors; pending options freeze. Confirmed deletion tombstones stale parent feed rows. Not interested says this session, with Undo, rather than claiming backend ranking changes. Existing server authorization remains authoritative.
- **Offline / visual:** actual Explore offline/reconnect retains screen, without promising an automatic outbox. Share/whisper-share/options/report focus, Back and width checked at 393px, 320px dark/125% text and 1280px; real-shell navigation at the same sizes. Existing Liquid Glass/accessibility/performance rules remain intact.

### Acceptance and evidence

New `test:integration`: **31 scenarios / 32 TAP tests passed**, wired into CI. Updated deep-link/Back/pluralisation units **36/36**, also in CI. Full browser reruns: remaining interactions **67 TAP**, people/accounts **56**, chat thread **15**, prototype alignment **11**, chats list **12**, sign-in/reset **9**, signup/status gates **12**, Explore **27**, touch targets **4**, reduced motion **2**. **247 browser TAP tests including suite wrappers**, all passing; not 247 fully audited user journeys. App/functions types, design/hooks guards, launch scope/modal/Phase 7/poll checks and diff whitespace check pass. Production-config-shaped dummy-env build **175.7 KB first-load JS / 29.8 KB CSS**, below 192 KB internal JS alarm / 200 KB JS / 40 KB CSS. Existing ineffective dynamic-import warning is non-blocking.

[Detailed review / evidence / remaining acceptance](ui-ux-comparison/batch5/integration-review.md) · [Narrow Share](ui-ux-comparison/batch5/share-320-dark-xl.jpg) · [Narrow Report](ui-ux-comparison/batch5/report-320-dark-xl.jpg) · [Saved post return](ui-ux-comparison/batch5/saved-post-reopened.jpg) · [Campus pair](ui-ux-comparison/batch5/campus-return-comparison.jpg).

**18 viewport/state captures + 3 context pairs = 21 JPEGs**. Sheet captures are production-component fixtures; six captures use the real application shell with synthetic local HTTP. Context pairs have different data/chrome; Original A's 71-destination baseline has no standalone share/report/options image to certify against.

**Ledger remains 66 partially worked/audited live destinations + 2 preview replacements + 3 launch-deferred = 71.** Batch 5 expands outgoing-action evidence rather than declaring new fully completed screens. The original five-batch sequence is now delivered at bounded scope; it was an estimate, not a claim of exhaustive parity. Further work should expand remaining scenario inventories, then separately authorize real-device/live-service checks. Native keyboard/camera/gallery/share/push/email/haptics, live RLS/unmask audit/storage/broadcast/attendance/realtime and multidevice conflicts remain unverified. UI liveness cannot cancel an already-sent request. Faculty remains an existing group/composer, check-in remains device/session-only, and Market/Rides/anonymous-comments/voice-call launch gates are unchanged.


## Final cross-screen sweep — 10 December 2026

One substantial pass extends the five batches rather than restarting a screen-by-screen “Continue” cycle. Notice/Search/Notifications/Settings origins, UID-owned search draft return, compact accessible page headings, seven real Create destinations, schedule/notice save/delete and account-boundary behavior are now covered. Confirmed deletes require one returned row; device-local marks and storage refusal remain honest. Whisper identity-lookup copy now matches the recorded serious-safety/moderation authorization path rather than inventing a report prerequisite. Narrow XL storage values no longer split their number and unit.

Validation: **70/70 unit files (580 TAP including wrappers)**; **27/27 isolated SQL fixture files**, plus the separate **100-actor / 600-check synthetic harness**. Browser discovery initially passed **22/25 files**; all three were investigated and passed focused reruns, yielding **25/25 latest per-file results / 380 TAP including wrappers** across original passing files and reruns—not an all-green initial invocation. The final-screen repeat passes **26/26 TAP**. Two original Campus readiness timeouts did not reproduce and their root cause remains unproven. Lint/types/design/hooks, build, budgets, migration names and whitespace checks pass. Build: **175.9 KB first-load JS / 29.8 KB CSS**, below the existing budgets.

[Final review, qualifications and evidence](ui-ux-comparison/final-sweep/review.md) · [71-destination evidence index](ui-ux-comparison/final-sweep/destination-evidence.csv) · [Machine-readable results](ui-ux-comparison/final-sweep/acceptance-summary.json).

The ledger remains **66 partially worked/audited destinations + 2 preview replacements + 3 launch-deferred = 71**. Destination links are not a completed outgoing-control graph or exact visual parity. Read-only live project/policy/deployment observations are documented in the review; there were no production writes or deployments. Physical devices, real auth/delivery/realtime/storage/role workflows and exhaustive pixel/action sign-off remain unverified. Existing Market/Rides/anonymous-comments/voice gates are unchanged.


## Coverage ledger

`prototype-screen-coverage.csv` records all 71 captured Original A destinations and marks the partially implemented roots, composition destinations and thread/action destinations. It is an initial destination inventory, **not an exhaustive click graph**. Before calling a screen complete, enumerate every outgoing control and record success, cancel/back, loading/empty/error, permission/role and offline/retry scenarios as applicable. Refined real-action captures and the current app’s earlier 150-screen tour supplement this inventory; Original B has only four simulated signed-in roots inspected.

## Completion standard

No “every screen matches” claim until remaining passes and scenario expansion are done. Native camera/file pickers, keyboard geometry, permission prompts, haptics, deep links, realtime delivery and Liquid Glass optical behavior need device checks beyond desktop Chromium. Visual parity must not remove security, accessibility, performance fallbacks or real data integrity.
