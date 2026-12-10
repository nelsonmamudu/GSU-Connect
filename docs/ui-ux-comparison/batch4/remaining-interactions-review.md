# Feed, Moments, notifications & gates — large batch 4

10 December 2026 · Bounded implementation and browser verification, **not exhaustive pixel parity, live-backend/security-policy or native-device certification**.

This batch groups post details/replies, polls, whispers and their composers, Moments/viewfinder, notification inbox, staff notice/radar composers, verification review/status, authentication regression and shared data/boot states. Market, Rides, anonymous comments and voice-call launch flags remain unchanged. No production writes, deployment, commits or connected-app operations.

## Visual review

Production-component fixtures use synthetic identities/data. Authentication, status gates and the official-room capture use the real application shell against local HTTP doubles. Fixture navigation is visible in some screenshots; prototype phone chrome, sample counts and content deliberately differ. Camera imagery is a synthetic blank stream, **not a real device-camera demonstration**. Shared-state fixtures prove component geometry/semantics, not every screen's data lifecycle.

| Surface | Prototype comparison | Narrow dark / 125% text |
| --- | --- | --- |
| Signed post | [a-05](post-comparison.jpg) | [320px](post-320-dark-xl.jpg) |
| Poll post | [a-06](poll-comparison.jpg) | [320px](poll-320-dark-xl.jpg) |
| Whisper | [a-07](whisper-comparison.jpg) | [320px](whisper-320-dark-xl.jpg) |
| Moment viewer | [a-08](moment-comparison.jpg) | [Moment rail](moments-320-dark-xl.jpg) |
| Camera | [a-09](camera-comparison.jpg) | Synthetic permission/recording lifecycle, not native capture |
| Notifications | [a-10](notifications-comparison.jpg) | [320px](notifications-320-dark-xl.jpg) |
| Official room | [a-16](official-channel-comparison.jpg) | Signed-in shell, synthetic room/message |
| Class check-in | [a-30](checkin-comparison.jpg) | Explicitly device/session-local, not official attendance |
| Named composer | [a-40](composer-comparison.jpg) | [320px](composer-320-dark-xl.jpg) |
| Whisper composer | [a-41](whisper-composer-comparison.jpg) | [320px](whisper-composer-320-dark-xl.jpg) |
| Poll composer | [a-42](poll-composer-comparison.jpg) | Existing real choices/validation, not demo totals |
| Staff notice composer | [a-43](notice-composer-comparison.jpg) | [320px](notice-composer-320-dark-xl.jpg) |
| Staff radar | [a-44](radar-comparison.jpg) | [320px](radar-320-dark-xl.jpg) |
| Verification queue | [a-57](review-comparison.jpg) | [320px](review-320-dark-xl.jpg), [rejection](review-rejection.jpg) |
| Welcome / sign-in / forgot | [a-58](welcome-comparison.jpg) · [a-59](signin-comparison.jpg) · [a-60](forgot-comparison.jpg) | Existing auth retained, not a new redesign |
| Sign-up | [Proof a-61](signup-proof-comparison.jpg) · [Details a-62](signup-details-comparison.jpg) · [Secure a-63](signup-secure-comparison.jpg) | Real wizard order intentionally differs from prototype |
| Account status | [Pending a-64](pending-comparison.jpg) · [Rejected a-65](rejected-comparison.jpg) · [Suspended a-66](suspended-comparison.jpg) | Real proof/decision states, no simulated approval |
| Shared data states | [Offline a-67](offline-comparison.jpg) · [Loading a-68](loading-comparison.jpg) · [Empty a-69](empty-comparison.jpg) · [Error a-70](error-comparison.jpg) | Each component checked at 393px, 320px dark/125%, and 1280px |
| Boot | [a-71](boot-comparison.jpg) | [320px](boot-320-dark-xl.jpg) |

## Implementation decisions

- **Post detail:** restored full-width post/reply sections rather than stacked floating cards; long poll choices wrap. Account/post-keyed state prevents old drafts/results appearing on another post/account. Synchronous locks serialize likes, reply likes, votes and reply sends; failed replies retain the text. Reply-list retry and deep-link retry are real service calls. A temporary read failure no longer becomes “Post removed”. Reply-count callbacks use the latest shell callback without refetching when an inline callback identity changes; parent updates no longer occur inside reply-state updaters.
- **Feed/composers:** named/anonymous/poll composition retains actual services, audiences and safe identity storage. Account-keyed local state; synchronous submission lock; disabled content while posting; failed publication preserves the draft. Whisper replies stay launch-disabled. No sample counts, identities, attachment successes or poll results are fabricated.
- **Moments:** account-local seen/appreciation flags remain cosmetic, not social counts. Viewer/camera focus confinement, background scroll lock, Back/Escape and input-safe arrow handling. A late profile read no longer clears a typed reply. Reply handoffs are guarded against navigation to another clip. Media/source failures are visible and metadata probing has a timeout. Late camera grants release tracks; cancel/unmount detaches recorder callbacks and stops tracks/timers so cancellation does not publish. The capture mode says Video, and the stop glyph is an unambiguous rounded square. Native codecs/audio/recording behavior remains a device task.
- **Notifications:** read badges change after confirmed writes; write failure is announced without blocking the destination. Mark-all serializes against read mutations; older in-flight refresh results are invalidated after confirmed changes. Account/request generations reject stale reads. Filter tabs support arrows/Home/End; Escape respects overlaid dialogs. No push-delivery guarantee is added.
- **Staff notice/radar:** real role/scope checks retained. Notice publish/attachment operations have synchronous locks and pending-field/dismissal protection. Radar has focus/scroll/Back/Escape handling and pending fields freeze; parent save/clear guards recheck current broadcast eligibility. Radar fixture acceptance verifies the modal/callback contract, not server-authoritative live broadcasting.
- **Review/status:** decisions serialize; proof reads are generation-guarded; rejection alert has focus/Back/Escape and retains failed reasons. Confirmation says account approved/reason recorded rather than asserting notification delivery. Status gates are UID-keyed; stale status checks are invalidated on unmount; sign-out failure is visible. Existing fail-closed access checks and proof/recovery flows remain authoritative.
- **Shared presentation:** sheet subtitles use full header width rather than being squeezed beside actions at large text sizes. Initial/auth-chunk loading share a branded, announced busy state using the same cap as Welcome. Offline assistive text no longer promises an automatic message outbox that is not implemented.
- **Auth/official/check-in audit:** existing welcome/sign-in/forgot/signup/gate behavior is retained and regression-tested, not gratuitously restyled. Official faculty-room navigation and the explicitly session-only Campus check-in have bounded real-shell/component coverage. The faculty room currently uses the existing group conversation, including its real composer, rather than introducing the prototype’s read-only channel protocol without backend support. That distinction remains an integration item. These are not full permission/attendance certifications.

## Acceptance

`test:remaining-interactions` covers **66 scenario subtests / 67 TAP tests**: sixteen surfaces at 393px light, 320px dark/125% type and 1280px desktop; failed send/read/publish/review and retry; account draft reset; inline parent reply-count callback; serialized poll vote/tally; named/anonymous publication identity; real persisted poll question/options; notification write failure and destination handoff; tab keyboard navigation; rejection focus/Back; viewer media error; invalid clip format; late camera grant cleanup and recording cancellation; pending notice/radar dismissal and field freeze; shared state semantics/actions.

Reproduce:

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_REMAINING_DIR=qa-tour/reference/batch4 npm run test:remaining-interactions
```

The suite is included in package scripts and CI. Browser tests block external requests and use local doubles. Relevant existing suites cover authentication/proof/Turnstile, signup/status gates, launch restrictions/anonymous comments, Campus notices/check-in, chat threads/official room, prototype alignment, account/settings regressions, reduced motion and touch targets. A stale haptic source assertion was updated to recognize the explicit local sign-out scope/reset before confirmation, not to relax the haptic requirement.

Final regression totals: thread/official room **15 TAP**, signup/status gates **12**, sign-in/reset **9**, Campus/notices/check-in **13**, people/accounts after the shared-sheet change **56**, touch targets **4**, reduced motion **2**; all passed. Auth/proof/Turnstile, launch-browser and prototype alignment also passed during this batch. Lint/types/design guards, launch scope, modal semantics, Phase 7, poll/engagement checks and diff validation passed. Placeholder-config production build passed at **175.4 KB first-load JavaScript / 29.8 KB CSS**, below the 192 KB JS internal alarm and 200 KB JS / 40 KB CSS limits; existing ineffective dynamic-import warning remains non-blocking.

Published evidence contains **67 captures + 28 comparison pairs = 95 JPEGs**. Raw PNGs/build output stay under ignored `qa-tour/reference/batch4/`; only review-sized evidence is published here.

## Limits and integration handoff

- This is a destination-ledger milestone, not “every button/scenario complete”. Twenty-eight former baseline destinations now have bounded implementation or regression-audit evidence. The ledger contains **66 partially worked/audited live destinations + 2 verified preview replacements + 3 launch-deferred destinations = 71**. No live destination is baseline-only, but none is certified exhaustive by this count.
- The next planned batch is **integration/regression**: real-shell cross-tab/deep-link/back stacks, role/capability transitions, remaining report/share/bookmark/repost/options controls, loading/offline/reconnect transitions, text/contrast/motion combinations, stale responses and cross-screen consistency. Expand the inventory wherever further scenarios are discovered.
- Real device camera/gallery/microphone/keyboard, playback/audio/codecs, haptics, backgrounding, native Back/share, push and email delivery remain unverified here. Radar fixture tests do not certify real broadcasts or clearing/countdowns. Synthetic HTTP success does not establish live RLS or storage permissions.
- UI liveness guards do not cancel requests already sent. Profile/approval/role/proof operations may be sequential/non-atomic; their partial-success reconciliation and cross-client conflicts still need service/device-level verification.
- Offline components do not establish a general mutation queue or guaranteed automatic sending on reconnect. Local check-in is not official attendance. Anonymous comments, live Market/Rides and voice-call flows remain disabled rather than replaced with fake successes.
