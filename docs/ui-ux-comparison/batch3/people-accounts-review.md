# People, profiles & accounts — large batch 3

10 December 2026 · Implementation and bounded browser verification complete. **Not exhaustive pixel, live-service, security-policy or native-device certification.**

This batch groups member/lecturer contact profiles, own Profile/Edit/photo, Settings and its Appearance, Notifications, Privacy, Security, Data, Language, Help, Blocked and Saved pages. Existing services, permissions, moderation rules and launch flags remain authoritative. No production writes, deployment, commits or connected-app operations.

## Visual evidence

| Surface | Original A pair | 393px light | 320px dark / 125% text | 1280px desktop |
| --- | --- | --- | --- | --- |
| My profile | [a-46 pair](profile-comparison.jpg) | [Capture](profile-393.jpg) | [Capture](profile-320-dark-xl.jpg) | [Capture](profile-1280.jpg) |
| Edit profile | [a-47 pair](edit-comparison.jpg) | [Capture](edit-393.jpg) | [Capture](edit-320-dark-xl.jpg) | [Capture](edit-1280.jpg) |
| Settings | [a-48 pair](root-comparison.jpg) | [Capture](root-393.jpg) | [Capture](root-320-dark-xl.jpg) | [Capture](root-1280.jpg) |
| Appearance | [a-49 pair](appearance-comparison.jpg) | [Capture](appearance-393.jpg) | [Capture](appearance-320-dark-xl.jpg) | [Capture](appearance-1280.jpg) |
| Notifications | [a-50 pair](notifications-comparison.jpg) | [Capture](notifications-393.jpg) | [Capture](notifications-320-dark-xl.jpg) | [Capture](notifications-1280.jpg) |
| Privacy & access | [a-51 pair](privacy-comparison.jpg) | [Capture](privacy-393.jpg) | [Capture](privacy-320-dark-xl.jpg) | [Capture](privacy-1280.jpg) |
| Account security | [a-52 pair](security-comparison.jpg) | [Capture](security-393.jpg) | [Capture](security-320-dark-xl.jpg) | [Capture](security-1280.jpg) |
| Data & storage | [a-53 pair](data-comparison.jpg) | [Capture](data-393.jpg) | [Capture](data-320-dark-xl.jpg) | [Capture](data-1280.jpg) |
| Language | [a-54 pair](language-comparison.jpg) | [Capture](language-393.jpg) | [Capture](language-320-dark-xl.jpg) | [Capture](language-1280.jpg) |
| Help | [a-55 pair](help-comparison.jpg) | [Capture](help-393.jpg) | [Capture](help-320-dark-xl.jpg) | [Capture](help-1280.jpg) |
| Saved | [a-56 pair](saved-comparison.jpg) | [Capture](saved-393.jpg) | [Capture](saved-320-dark-xl.jpg) | [Capture](saved-1280.jpg) |
| Member contact profile | [a-32 pair](public-comparison.jpg) | [Capture](public-393.jpg) | [Capture](public-320-dark-xl.jpg) | [Capture](public-1280.jpg) |
| Lecturer contact profile | [a-33 pair](lecturer-comparison.jpg) | [Capture](lecturer-393.jpg) | Shared component checked above | Shared component checked above |

Real-shell captures, still using synthetic HTTP: [Profile](signed-shell-profile.jpg), [Appearance](signed-shell-appearance.jpg).

**55 JPEG evidence images:** 42 captures and 13 comparisons. Most captures mount the actual production components in a fixture with explicit account-switch/refresh controls and simplified chrome. Content differs from the prototype. The two real-shell images verify the actual pushed navigation; neither is a production account/session. Viewport captures of scrollable pages/sheets are not full-page inventories. No pixel-diff, keyboard, physical gesture or Liquid Glass optical/motion parity claim.

## Implemented and repaired

### Profile, Edit and photo

- Account-keyed Profile resets previous-account activity/dialogs immediately. Posts and Moments load independently: a failed Posts request no longer hides a successful Moments result. Activity state clears before a new account/retry loads.
- Preserved the signature rotating connect card, real engagement counts, named-only activity and existing Posts/Moments/Saved controls. Stat labels can wrap. Sharing reports real clipboard/share failures, while native-share cancellation remains quiet.
- Edit drafts are initialized on opening/account change, **not overwritten by a same-account realtime profile refresh**. A synchronous save guard prevents duplicate submission; fields/photo/study handoffs freeze during a save. Approved-name and immutable ID restrictions are unchanged. Narrow read-only name/ID rows stack rather than squeezing IDs into a vertical column. Public bio/course/spot visibility is disclosed.
- Bio, study profile and optional name remain separate real service writes. If a later write fails, the sheet warns that some changes may already have saved and retains the draft for retry; no atomic-save claim. Account/unmount checks stop subsequent stages/callbacks where possible, not a request already sent.
- Photo decoding and preset selection now share one synchronous busy guard and account/unmount callback protection. Invalid images give safe local validation errors; accepted JPEG/PNG/WebP inputs are capped at 20 MB and centre-cropped to a 512px JPEG before the existing upload router. The interface states that processing behavior. The existing final avatar-size limit and admin-preset filtering remain.

### Member and lecturer contacts

- Circular avatar, real short bio and wrapping department/spot fields improve continuity with Profile. Private IDs/phone stay absent in directory contacts; staff use genuine Staff standing.
- Contact modal now locks background scrolling and handles Android Back as well as top-layer Escape/focus confinement. Account/target-keyed state and operation/unmount guards prevent previous contacts' feedback mutating a replacement.
- Block/unblock failures are announced and can retry. Message is disabled while blocked or suspended, or while a block write is pending; no local unblock success is invented before the service resolves.
- **Intentional architecture exception:** public profiles remain the existing contact sheet, rather than adding a fake public Posts/About/Connect route with fabricated counts. Server-side block/moderation/role authorization was not changed. Exhaustive administrator actions are not certified by this batch.

### Settings and account safety

- Preserved inset grouped pages and actual push navigation. Narrow account identity and long root labels wrap. Account-keyed Settings isolates preference state, edit dialogs and typed passwords across account replacement.
- Local and all-device sign-out now require an explicit scope-aware confirmation; global cancellation sends no logout request. Sign-out, Change Password and Delete dialogs use shared focus confinement/return, top-layer Escape, body locking and scroll constraints. Back is consumed during a pending sensitive action instead of falling through to the page underneath. Password fields have associated labels, freeze while submitting, and clear when their dialog closes; recovery password clears on leaving Security. Sensitive actions have synchronous duplicate-submit guards.
- Notifications gain a read-error retry instead of an endless Loading state. Preference and device-push changes serialize through one lock, all dependent server controls freeze while saving, and failure does not optimistically claim a saved switch value. Existing real channels and quiet hours remain; no fake mentions/reminder toggles were added.
- Recovery-status failure is shown as unknown with retry, not treated as a confirmed missing/verified address. Verification send keeps the old address active and labels the new address pending; current-password verification and Turnstile/server reauthentication remain intact.
- Blocked-list writes serialize, announce failures and update resolved local state. Saved messages now have separate Open/Unstar buttons instead of invalid nested buttons; failed unstars are announced, successful unstars leave the visible list immediately, avoiding an accidental toggle back while waiting for refresh.
- Offline-clear failures are surfaced. Runtime-cache clearing preserves app-shell precache. Data export uses the actual JSON exporter/download utility and refuses to start a late download after Settings unmount.
- Privacy accurately describes fixed visibility, now including bio/study spot. English alone remains selected; unfinished translations and two-step verification stay Soon. The current-device row is retained; no fabricated remote-device list, biometric switch, privacy toggle or successful deletion is introduced. Existing support/policy links and independence disclosure remain.

## Acceptance and regressions

`npm run test:people-accounts`: **55 scenario subtests / 56 TAP tests passed**:

- Twelve surfaces at 393px light, 320px dark/125% text and 1280px desktop; document overflow, readable Edit identity layout, private-data absence and modal dismissal. Edit captures accompany all three own-profile sizes; lecturer gets a separate role check.
- Edit draft survives same-account refresh; failed write/retry, bio and encoded study-spot writes, pending field/dismissal protection, successful callbacks and account-local draft reset.
- Nested Edit/photo focus; invalid decode, preset write failure/retry, admin-only preset absence; **real browser image decode/canvas compression → local synthetic presign → JPEG PUT → profile metadata write**. This is not a production B2 upload or a physical camera test.
- Independent Posts failure/Moments success, retry, connect-card flip and honest clipboard failure.
- Notification read retry, serialized control lock, failed-save unchanged state and quiet-hour writes. Device permission/delivery is not exercised.
- Password mismatch, real password-verification service path against synthetic Auth, failed update/retry, pending freeze, Back/Escape protection and cleared secrets on reopen/account replacement.
- Recovery read retry and verification-send request with pending—not verified—outcome. No email was delivered.
- Password-confirmed deletion refusal, missing-function/manual fallback, NDPA mail link and cancel. **No account was deleted**; automated success and native deletion/sign-out lifecycle remain unverified.
- Contact Block failure/retry/Unblock/Message gating, no private identity leakage, member/lecturer role presentation and Back.
- Blocked-list errors/retry, saved message jump, unstar failure/success, bookmarked-post callback, no nested buttons.
- Local/global sign-out confirmation, global-scope explanation and no-request cancellation; alert Tab confinement/Escape/cancel; Appearance preference persistence; disabled translations and truthful no-toggle privacy page.
- Actual browser Cache API runtime deletion with precache retained; actual downloaded JSON contents parsed; granted staff-door callback; real signed-in Profile → Edit → Settings → Appearance → Back route using the real shell and synthetic HTTP.

Shared browser suites passed: Explore discovery, chat info, Campus tools, reduced motion, touch targets. Static/unit suites passed: launch scope, modal semantics, connect card, display preferences, push preference sync, push device state, Phase 7, core permissions, Back, recovery-email and password-reset tests. App/functions types and all lint/design guards passed. Final placeholder-config production build/budget: **174.9 KB first-load JS / 29.8 KB CSS** (budget-script units); existing ineffective dynamic-import warning remains non-blocking. `git diff --check` clean. New suite is in package scripts and CI.

The first acceptance run found fixture selectors using visible headings instead of the controls' actual accessible names, assertions expecting raw backend errors despite safe error sanitization, and assumptions about study-spot/unstar storage that did not match the existing service. Tests were corrected to the actual encoded study-course field and toggle-star RPC; **sanitization, storage routing and permissions were not weakened**. Visual review also caught narrow IDs wrapping into an unreadable sliver; identity rows now stack.

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_ACCOUNTS_DIR=qa-tour/reference/batch3 npm run test:people-accounts
```

## Coverage and remaining boundaries

Inventory: **38 live destinations partially worked + 2 verified preview replacements + 3 launch-deferred baseline destinations + 28 other baseline-only = 71**. Thirteen destinations gain bounded coverage here (a-32/33 and a-46 through a-56). Forty have implementation/preview evidence; that is **not forty complete screens or an exhaustive action graph**. Market/Rides and their deferred transactions remain unchanged.

Remaining in these areas: exhaustive role/scope/admin/moderation/block/privacy matrix; atomic/concurrent/multi-device profile and block updates; every account switch during every in-flight service mutation; live activity/moment playback/leaderboard; full native camera/gallery/HEIC/large-image behavior; actual native share/download/clipboard and keyboard geometry; real notification permissions, push delivery/background resume; successful live password/recovery/reauth/email verification; automated deletion success, real sign-out/push teardown, quota/offline conflicts; full shell legal-sheet/email-client handoffs; missing/deleted saved-message navigation and realtime cross-device conflicts. Backend RLS, server endpoints and launch flags were not changed or audited against production.

Two planned batches remain: remaining interactions and final integration/regression. Remaining action inventory may require expansion; no complete-app parity claim.
