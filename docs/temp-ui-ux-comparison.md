# GSU Connect — reference versus current app

**UI/UX comparison · 10 December 2026**  
Current app: `48376143fd76d0effc574f8a1ddc4fd5b0d5cc6e` plus documentation/capture tooling only.  
Reference: [nelsonmamudu/Temp](https://github.com/nelsonmamudu/Temp), `main` at `fd195482` when retrieved.

## Verdict

**Your app already belongs to the reference’s design family. The remaining work is targeted consistency and interaction polish—not a redesign or a replacement of the production implementation with the demo.**

The green/gold wash, solid content surfaces, floating glass navigation, contextual header capsule, official serif headlines, campus hero, grouped settings, Create grid and immersive Focus room are substantially aligned. Current accessibility and real account workflows must survive any further alignment.

The strongest remaining differences are:

1. **Pulse density:** ordinary signed posts are still separate rounded cards, rather than the reference’s full-bleed rows and hairline separators.
2. **Navigation containers:** New group is a sheet; person profiles and chat info use dialog/overlay implementations instead of consistently participating in the pushed-page stack.
3. **Chats layout:** five filters wrap onto two rows at 393px; the reference uses a single horizontal strip.
4. **Secondary-screen density:** Library’s large filter block competes with the files. GPA has more controls and explanation than the lean reference.
5. **Thread presentation:** current bubble tails, faint doodle wallpaper and action sheet are a deliberate-looking WhatsApp-style interpretation; the reference is calmer and uses a floating message context menu.

There is **no defensible percentage of “every scenario matched.”** The evidence below separates observed UI, source findings, simulated prototype actions and unverified production behavior.

## 1. What was actually examined

### Reference inventory and provenance

The latest repository contained two deliverables:

- `apple-design-and-app-comparison.zip` — 2,373,510 bytes; 69 extracted entries; Git blob `c2a423db7ea3c22d24ec2da49abee76b9fd6f627`.
- `GSU-Connect-Design-and-Backend-Review.pdf` — 300,721 bytes; 13 pages; Git blob `343279d104f9d1d8c37f3b79b2b82802639cf7ee`.

The ZIP is not one canonical app. It contains a comparison studio with a **Refined** React prototype, **Original A** (Final interface HTML), **Original B** (earlier redesign studio), and written blueprint/review material. These versions differ. Original B has more greeting/profile serif styling and card-like posts; Original A and Refined are closer to the repository’s locked Final direction.

The existing project rules in `docs/design-final-alignment.md` and `docs/product-invariants.md` remain the decision baseline. A new prototype is comparison evidence, not an automatic instruction to override those rules.

### Evidence gathered

- Read the complete 13-page PDF and inspected the reference’s application, state/store, navigation, screen, overlay and UI implementations.
- Exercised Original A’s **71 atlas destinations**: four tabs, posts, chats, campus tools, Explore, composers, account/settings, signed-out gates and system states. These are destination/scenario captures, not proof that every outgoing action works.
- Explored Refined’s screen atlas and display/account states. Corrected the initial atlas-only captures with **11 real-action captures**: Create, composer, filled composer, camera, Moments, New chat, Filters, Focus, check-in, Share and Report. Create also dismissed after a pointer drag in this browser run.
- Opened Original B, completed its simulated sign-in and inspected its four tab roots. Its entire nested action tree was **not** exhaustively tested.
- Captured **21 fresh current-app screens**, mostly at **393 × 852 CSS pixels**, plus a 900px Campus capture. Used the previously completed **150-screen / 112-page current-app tour** for wider account, staff, settings and scenario context.
- Inspected current components and re-ran selected design/accessibility guardrails.

Both running apps used local fixture/demo data. No production records or deployment settings were changed. Live email, storage authorization, native permissions, push delivery, calls and realtime behavior were not validated by this comparison.

**Capture caveat:** prototype images include a simulated status bar/home indicator; browser app images do not. Compare content hierarchy, not absolute top offsets. Names, counts, dates and timetable entries differ between fixtures. These are not visual defects.

## 2. Overall look and feel

| Area | Comparison | Recommendation |
|---|---|---|
| Color | Green primary, gold accent and soft green/gold top wash are recognizably consistent. | Keep. Do not copy faint prototype labels at the cost of contrast. |
| Glass | Both reserve prominent glass for floating controls and overlays; current app has intensity and opaque accessibility modes. | Keep the established glass system; do not add blur to every content card. |
| Type | Current sans-first UI and official-notice serif align with the Final rules. Refined still contains italic serif profile bio text. | Preserve current scoped serif rule; do not reproduce prototype inconsistency. |
| Shape | Shared rounded groups, pills, icon tiles, green hero and floating tab bar are close. | Fix the signed-feed exception, not every radius globally. |
| Hierarchy | Current screens sometimes explain more and expose more filters than the prototype. | Prioritize task visibility; preserve real production controls through progressive disclosure. |
| Motion | Current source already implements push/parallax, interactive edge-back and draggable sheets. | Test interruptions, cancellation and nested routes rather than reimplementing motion from screenshots. |
| Accessibility | Current controls are often larger than their reference equivalents. | Keep real ≥44px targets, visible focus and accessibility preferences. Visual fidelity is not a reason to shrink hitboxes. |

## 3. Screen-by-screen comparison

**Evidence labels:** **Observed** = fresh UI capture/action; **Source** = implementation inspected; **Tour** = existing 150-screen tour; **Simulated** = demo/local behavior only; **Unverified** = no independent end-to-end confirmation.

| Screen / flow | Current versus reference | Evidence and disposition |
|---|---|---|
| Welcome | Same calm wash, app mark, floating sample cards, strong green CTA and independent-app disclaimer. Current copy is explicit about the audience. | Observed. Broadly aligned. |
| Sign-in / recovery | Same rounded field/CTA language. Current real authentication has validation, recovery paths and anti-abuse behavior beyond the demo. | Tour + source. Preserve production safeguards; do not add fake Face ID. |
| Sign-up | Reference A shows proof → details → secure; current uses details → account → skippable proof. | Tour + locked rules. Intentional workflow, not a defect. |
| Pending / rejected / suspended | Same tonal hero/timeline/account-summary direction. Current distinguishes incomplete proof and real review states. | Tour + reference atlas. Preserve truthful status and review timing; do not promise a fixed approval time. |
| Pulse root | Header capsule, Moments, segmented tabs, composer and pinned notice strongly align. The current fixture has fewer Moments. | Observed. Data-count difference is not a missing strip. |
| Signed feed posts | Current rounded cards and inter-card gaps reduce continuous feed density. Final/Refined use flat full-width white rows. | Observed + `ConfessionsView.tsx`. Highest-confidence visual gap. |
| Official notice | Green-tinted pinned treatment, serif headline and Campus action are already present. | Observed. Keep. |
| Whispers / post replies | The reference demonstrates anonymous quote cards and reply pushes. Current has launch-specific anonymous-comment restrictions. | Tour + source. Do not enable deferred anonymous comments just to mimic the demo. |
| Moments / camera | Refined opens immersive viewer/camera covers; camera is explicitly a placeholder. Current Create → Moment invokes the device file picker. | Reference action + prior current capture. Native capture/permission/editor parity unverified. |
| Search / notifications | Reference expects pushes with recent/trending/grouped results. Current dedicated routes exist and are in the tour. | Tour + source. No new missing-route finding established. |
| Chats root | Search, pins, grouped rows and badges are close. Current Direct filter wraps to a second row on 393px. | Observed. Use a single scrollable strip without reducing target size. |
| Class / direct / official thread | Current uses green/white bubbles, tails, faint campus wallpaper and an unobtrusive composer. Refined is plainer. | Observed + source. Style decision, not proof of broken messaging. |
| Message reactions | Current reactions already attach to bubbles; small visual pills sit in 44px buttons. | Observed + `ChatsView.tsx:4973–5009`. PDF’s recommendation is partly already satisfied. |
| Message actions | Current context opens a bottom sheet with selected-message preview and action list; reference floats a menu near the bubble. | Observed. Optional fidelity change; retain keyboard/screen-reader access and safe destructive actions. |
| New chat / New group | Reference: New chat sheet → New group push. Current New group uses `GlassSheet`. | Reference action + current source. Container mismatch with the locked Final map. |
| Chat info | Current group info is a full-height right overlay with dialog semantics. Reference is a pushed screen. | Source. Appearance may be similar on mobile; stack/history/gesture parity needs route-specific verification. |
| Person / lecturer profile | Current `UserProfileModal` uses dialog semantics; reference pushes the person screen. | Source. Migrate only with correct back/focus restoration; role semantics alone do not prove an inaccessible screen. |
| Campus | Shared green/gold class hero, Today section, toolkit and Focus entry. Current “A free day” is correct for its selected fixture date. | Observed. Do not fabricate classes to match a Monday demo. |
| Notices | Same official serif hierarchy and scoped chips; current exposes acknowledgement/audit metadata. | Observed. Keep real controls; trim secondary copy only if readability improves. |
| Library | Current puts search, faculty/department/level, type, scope and sort controls before resources. Refined is leaner with course folders and compact file rows. | Observed. Progressive disclosure has stronger value than cosmetic radius adjustments. |
| GPA | Ring/summary/course rows are present. Current adds semester/CGPA explanation, summary copy and PDF export controls. | Observed. Keep capabilities; demote secondary actions so grades remain the main task. |
| Timetable / calendar | Reference timeline/month-grid language is represented. Current date/empty-state differences are fixture-driven. | Observed. No missing-calendar finding. |
| Focus | Both use a dark immersive cover, mode selection, 25-minute timer and large start/reset controls. | Observed. Strong alignment; actual completion/persistence not re-tested here. |
| Check-in | Reference scanner/location UI and success are simulated; source uses a timeout. | Reference action + source. Not evidence of GPS, camera or attendance backend correctness. |
| Explore | Search above People/Market/Rides, study-buddy cards, directory chips and Filters follow the same structure. | Observed. Broadly aligned. |
| Market / Rides | Reference demo has active listings and seat requests. Current deliberately shows Coming soon. | Locked launch scope. Not a parity bug; keep deferred tables/features off. |
| Create / composers | Current closely matches the grouped tile grid. Reference versions disagree on exact doors and staff placement. Current keeps production permissions/disabled states. | Observed + Tour. Do not hide useful capability just to reproduce Refined’s smaller menu. |
| Share / Report | Refined sheets open through actual post actions; current sheets are documented in the tour. | Reference action + Tour. Toasts do not prove delivery or moderation. |
| My profile / member card | Same centered profile/stats/green-gold identity. Current preview opens the locked 3D Connect Card sheet instead of only flipping inline. | Observed + locked invariant. Preserve this intentional difference. |
| Settings / Appearance | Grouped rows, theme preview, Liquid Glass intensity, text size, Reduce Transparency and Reduce Motion already exist. | Observed. Do not treat the PDF slider suggestion as outstanding. |
| Security / devices | Current shows actual recovery/password options and an honest “Soon” two-step state; prototype includes simulated security/device controls. | Observed. Do not represent placeholder security as operational. |
| Admin / review | Reference queue approve/reject removes local demo rows. Current has real review workflows represented in the tour. | Tour + reference source. Backend permission correctness unverified here. |
| Offline / loading / empty / error | Reference has explicit switches and retry demonstrations. Current shared states and tour cover these patterns. | Atlas + Tour + source. A switch is not a network fault test; persistence and reconnect need separate testing. |
| Tablet / desktop | Current has a wide rail/centered layout above its documented breakpoint; 900px remains below the ≥1000px desktop threshold. | Source + 900px capture. Full fresh desktop matrix not performed. |

## 4. Prioritized remaining work

### P1 — consistency gaps supported by current evidence

**A. Flatten ordinary Pulse posts.**  
`src/components/ConfessionsView.tsx:1086–1227`: the signed-feed branch describes itself as full-bleed, but the post wrapper still has `rounded-[22px]` and ring styling. Make the feed group continuous; use hairline row separators and preserve the distinct pinned official and Whisper treatments. Verify polls, attachments, long text and reply actions at small/XL type in both themes. Avoid changing shared cards elsewhere.

**B. Make New group a real push.**  
`src/components/CreateGroupModal.tsx` currently uses `GlassSheet`; the locked map says New group is a push. Preserve selected members/name while navigating, prevent accidental duplicate submits, and test edge-back cancellation, hardware/browser Back and focus return to New chat.

**C. Normalize profile/chat-info navigation.**  
Inspect and integrate `UserProfileModal.tsx` and `chats/GroupInfoDrawer.tsx` with the pushed stack, rather than merely changing `role="dialog"`. Test nested profile → message → info journeys and return to the original scroll position. This is source-confirmed architectural divergence; its precise end-user gesture failure was not proven in this run.

**D. Keep Chats filters in one row.**  
At 393px, Direct wraps below All / Unread / Classes / Groups. Use `flex-nowrap`, horizontal overflow and nonshrinking chips, with clear selected state and keyboard focus scrolling. Keep ≥44px hitboxes; test 320px and XL text.

### P2 — reduce visual friction, with product judgment

- **Library:** keep search and primary category visible; collect faculty/department/level/sort in an expandable Filters surface, with applied-filter count/reset. Preserve offline/my uploads and permission-aware upload behavior. Goal: expose more useful resources before the first scroll.
- **GPA:** keep current local calculations, course management and export; tuck explanatory/secondary actions behind a summary or overflow affordance. Never remove rounding/scale clarity merely for resemblance.
- **Message menu:** decide whether floating context menus are worth the added anchoring/focus complexity. The existing action sheet is a valid alternative, but not a literal match. Preserve attached reactions.
- **Thread wallpaper/tails:** choose deliberately between the current WhatsApp-style expression and the quieter reference. This is aesthetic, not a proven usability defect.
- **Collapsed header:** current root titles are deliberately left aligned to avoid capsule overlap; reference centers them in a constrained region. Only change after long-title and XL-text collision tests.

### Do not “fix” these by copying the demo

- The permanent 3D Connect Card sheet and reduced-motion behavior.
- Deferred Market, Rides, calls and anonymous comments.
- Production sign-up order, proof skipping, recovery controls and anti-abuse checks.
- Larger accessible targets and stronger text contrast.
- Truthful empty states, device capabilities, permissions and approval timing.

No P0 usability/security defect was independently established by this UI comparison. The PDF’s security recommendations belong to a separate authorized live configuration review.

## 5. Which PDF recommendations are stale or not established?

| PDF assertion / recommendation | Finding against current work |
|---|---|
| Tour uses an old 75-page build / old tabs | Already addressed: the refreshed tour is **112 pages, 150 screenshots**, with Pulse / Chats / Campus / Explore. |
| Replace 27 native selects | Current `check:selects` passes. `SheetPicker` and related custom controls are present. Do not carry the old count forward. |
| Remove broad serif/italic use | Current `check:type` passes the project’s scoped-serif/no-italic rules. Refined itself still has an italic serif profile bio. |
| Add Liquid Glass intensity slider | Already visible in current Appearance. |
| Move permanent per-message action rows behind a menu | Current message actions are already in a context sheet, not a persistent action toolbar on every message. |
| Attach reactions to bubbles | Already implemented; keep accessible 44px buttons around smaller visual pills. |
| Live database/auth/deployment configuration | Not independently revalidated. Treat the PDF’s RLS, CAPTCHA, MFA, secret-scope and deployment claims as the prior author’s time-specific claims. |
| “Latest” Apple/iOS/social-app specifics | Not independently checked against primary platform sources. They are not needed to substantiate the concrete app/reference differences above. |

The review is useful as a design discussion, but its screenshots and counts must not become today’s bug list without verification. The studio repeats several of the same old counts.

## 6. Checks run and their limits

Selected checks passed:

- `check:selects`
- `check:type`
- `check:perf`
- `test:palette`: **17/17**
- Browser touch-target suite: **4/4**, including its negative fixture
- Browser reduced-motion suite: **2/2**

A separate geometry scan of visible buttons, links, tabs, switches and inputs across the 21 fresh current-app captures found **no measured target under 44px**. This does not inspect every hidden state or constitute a complete accessibility/conformance audit. Contrast, screen-reader order, real device gestures and all route combinations require dedicated validation.

Existing motion code was inspected in `PushedShellLayer`, `useEdgeSwipeBack`, `useMobileThreadMotion` and `GlassSheet`. It already contains 420ms push, −26% underlay parallax / brightness 0.9, 360ms pop and draggable sheet behavior with reduced-motion handling. Those source facts are not a claim of measured animation smoothness on Android hardware.

## 7. What the prototype does not prove

The reference is a strong visual/interaction sketch, not a production acceptance oracle:

- Many settings, security, help, reminder and share actions only show toasts or mutate local memory.
- Refined filter chips include fixed values/no-op change callbacks; the sheet’s presence does not demonstrate filtering.
- Camera is a placeholder; QR/location check-in success is timed locally.
- Refined official-channel messaging accepts local input; do not infer the same permission model is appropriate for the app.
- Reference approval/rejection, read receipts, typing, voice data and attendance do not establish server-side authorization or persistence.
- Initial Refined atlas labels for some overlays led to unchanged Pulse frames. Those false-positive images were excluded from findings; corrected real-action captures are used instead.

Remaining unverified work includes every nested Original B interaction, all native camera permission paths, actual report moderation/share delivery, complete desktop/landscape/XL/dark combinations, production reconnect behavior, backend security and real-device performance. That is why this report does not claim to have independently validated “every click, button and scenario.”

## 8. Recommended next implementation sequence

1. Flatten signed Pulse rows and lock a screenshot regression at 393px.
2. Fix the Chats filter strip without shrinking controls.
3. Move New group into the pushed stack, then evaluate person/chat-info integration.
4. Simplify Library/GPA secondary controls while preserving capabilities.
5. Review the thread/menu aesthetic as an explicit product choice.
6. Run existing design gates plus focused browser tests: nested back/edge-back, sheet drag/cancel, keyboard focus, XL text, reduced motion, dark/opaque mode and small-device overflow.
7. Refresh the tour only after visual changes are accepted.

**Scope of changes in this comparison:** documentation and evidence only. No app source, production database or deployment configuration was changed.

## Visual evidence

Each pair shows the **Refined reference on the left** and the **current app on the right**. They use comparable screen widths, but simulated OS chrome and different fixture data mean these are not pixel-diff baselines.

### Pulse — shared visual language

![Pulse comparison](ui-ux-comparison/pulse.jpg)

Header, notice, tabs and wash are close. The first ordinary current post is already visible below the notice; scroll the feed to assess row/card treatment, not fixture counts.

### Pulse after scrolling — full-bleed rows versus cards

![Scrolled feed comparison](ui-ux-comparison/feed-scrolled.jpg)

Reference posts run across the content width with hairline separators; current ordinary posts retain rounded corners and gaps. The reference’s scrolled header also overlaps its notice text in this capture—do not copy that artifact.

### Chats — single strip versus wrapping filters

![Chats comparison](ui-ux-comparison/chats.jpg)

Current Direct wraps onto the next line. Different pin counts and unread totals are fixture differences.

### Thread — quieter reference versus textured current treatment

![Thread comparison](ui-ux-comparison/thread.jpg)

Both use readable green/white conversations. Current tails and faint campus doodles are visible in the full-size capture.

### Message actions — anchored menu versus action sheet

![Message actions comparison](ui-ux-comparison/message-menu.jpg)

Current actions are already hidden behind a contextual interaction. Changing this is fidelity work, not removal of a permanent toolbar.

### Library — information density

![Library comparison](ui-ux-comparison/library.jpg)

The current filter block delays access to files. Preserve the capabilities but consider progressive disclosure.

### Create — strong family resemblance

![Create comparison](ui-ux-comparison/create.jpg)

Both use grouped tiles. Door counts differ across reference versions; launch permissions remain authoritative.

### Profile — preserve the locked member-card behavior

![Profile comparison](ui-ux-comparison/profile.jpg)

The green/gold identity treatment is already represented. The current card opens the permanent Connect Card sheet by design.

### Appearance — the slider already exists

![Appearance comparison](ui-ux-comparison/appearance.jpg)

Current theme, text-size and Liquid Glass controls are not outstanding PDF requests. Accessibility controls continue below the viewport.
