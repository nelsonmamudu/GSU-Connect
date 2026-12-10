# Explore & discovery — large batch 2

10 December 2026 · Implementation and bounded browser verification complete. **Not exhaustive live/device or pixel parity certification.**

This batch groups Explore People, directory filters, pushed Search, Create handoffs, and truthful Market/Rides previews. Marketplace and Rides launch flags remain **false**. No production writes, deployment or connected-app changes.

## Visual review

| Surface | Prototype comparison | 393px light | 320px dark / XL | 1280px desktop |
| --- | --- | --- | --- | --- |
| Explore People | [Pair](explore-comparison.jpg) | [Capture](explore-393.jpg) | [Capture](explore-320-dark-xl.jpg) | [Capture](explore-1280.jpg) |
| Filters | [Pair](filters-comparison.jpg) | [Capture](filters-393.jpg) | [Capture](filters-320-dark-xl.jpg) | [Capture](filters-1280.jpg) |
| Search results | [Pair](search-comparison.jpg) | [Capture](search-393.jpg) | [Capture](search-320-dark-xl.jpg) | [Capture](search-1280.jpg) |
| Create | [Pair](create-comparison.jpg) | [Capture](create-393.jpg) | [Capture](create-320-dark-xl.jpg) | [Capture](create-1280.jpg) |
| Market preview | [Pair](market-comparison.jpg) | [Capture](market-393.jpg) | [Capture](market-320-dark-xl.jpg) | [Capture](market-1280.jpg) |
| Rides preview | [Pair](rides-comparison.jpg) | [Capture](rides-393.jpg) | [Capture](rides-320-dark-xl.jpg) | [Capture](rides-1280.jpg) |

Additional evidence: [signed-in shell Explore](signed-shell-explore.jpg), [signed-in shell Rides preview](signed-shell-rides.jpg), [remote directory search failure](directory-search-error.jpg), [new profile survives an old DM completion](search-profile.jpg).

Pairs use Original A files a-04 (Explore), a-12 (Search results), a-38 (Filters), a-39 (Create), a-34 (Market), and a-36 (Rides), consistent with the manifest. These compare **different synthetic content and fixture chrome**. Component fixtures expose account-switch/callback controls; only the two signed-shell images use the real application shell, still backed by synthetic HTTP. No native status bar/keyboard or pixel-diff claim. Create and Filters scroll; a viewport screenshot does not show every lower control.

## Changes and intentional differences

- **Explore:** search CTA reflects its actual people/notices/files destination. Preview copy wraps; an explicit People return avoids a dead end. People-only header Filters disappears on preview segments; stale filter-sheet state closes. Study-buddy rail and grouped directory remain, using genuine loaded members/course/presence data rather than invented availability. Narrow identity rows now wrap instead of squeezing actions into names.
- **Filters:** faculty, role and level still apply immediately to the loaded directory, now explicitly stated. Level-only filtering activates the header indicator. Removable level/role chips and empty-result reset give visible escape paths. Role/faculty choices are real available values, not hard-coded prototype demo options.
- **Search:** account-keyed remount prevents a previous account's visible history/profile work carrying over. Recents reject malformed values, trim/cap terms at 200 characters, dedupe case-insensitively and remain clearable per account. Empty search shows real loaded announcement highlights rather than fabricated trending statistics. Search explicitly covers currently loaded people/notices/posts/files, not the entire backend. Pending/anonymous posts, expired posts and other-department restricted posts are excluded. Wrapped result rows retain real callbacks; Library opens Library rather than claiming an individual file preview.
- **DM/profile:** failure feedback is announced. Delayed DM responses cannot navigate after profile cancellation or Search unmount/account replacement. A dismissed profile's async completion also cannot close a newer contact. Existing service cache/idempotency and server permissions remain authoritative.
- **Create:** all 13 actions remain. Coming-soon tiles describe preview-only behavior; staff-only actions remain explainable by keyboard/touch with a nested focus-trapped alert and top-layer Back/Escape. A synchronous one-pick guard prevents duplicate routing. The existing compact icon-over-label layout is retained at three narrow/four wider columns rather than copying the prototype's two-column text-heavy menu; labels wrap and the sheet scrolls. Downstream composer certification is not implied by emitting a callback.
- **Ask the class:** only a matching nonempty department and same/unscoped level room may open; an unrelated fallback room is no longer selected. With no match it returns to Explore, not a pretend new class room.
- **Launch scope:** actual Market listings/details/selling and Rides offers/requests remain deferred. Preview screenshots are intentionally not visual replicas of fictional live listings, fares, seller inventory or ride seats.
- **Small regression repair:** the GPA unofficial disclaimer again keeps the explicit unofficial sentence next to its heading, while preserving disclosure of editable 3-unit/A planning defaults. No change to GPA calculations.

## Acceptance

`npm run test:explore-discovery`: **26 scenario subtests / 27 TAP tests passed**.

- Explore, previews, Filters, Create and Search at 393px light, 320px dark with 125% text, and 1280px desktop; document overflow and actual filter target sizes checked.
- Faculty/role/level activity, immediate apply, independent clearing, reset, zero results and directory pagination callback.
- Directory loading/error/retry/empty, remote search failure/retry and stale-query suppression.
- Explore keyboard segments, preview return, both Create preview handoffs, no listing/ride table requests.
- All 13 Create actions across staff/standard fixtures; both restricted explanations; nested Tab/Escape/Android-Back-handler behavior; duplicate pick and reopening.
- Recent history remember/dedupe/reload/account isolation/malformed values/length cap/persistent clear; result groups and hidden-content fences; highlights and each result-type callback; Back retains underlying directory scope.
- DM failure/retry/cache reuse, cancelled late navigation, and old completion cannot dismiss a newly opened contact.
- Real signed-in shell Explore → Filters → Search → Back, plus Create → Market/Rides previews. Auth and data are synthetic; no production user session was used.

Shared regression passes: Campus tools **30 scenarios**, chat composition **15**, prototype alignment **10**, reduced motion **2**, touch targets **4 TAP**, chat info **13**. Static suites: Create doors **7**, launch scope **13**, palette **17**, primitives **7**, Phase 7 **7**, modal semantics **1**, audience/core-permissions/Back **36 TAP**. Lint/app+functions types/performance/type/emoji/targets/native-select/hooks guards passed. Placeholder-config production build and budget passed: **174.9 KB first-load JavaScript / 29.7 KB CSS** (budget-script units); existing ineffective dynamic-import warning remains non-blocking. `git diff --check` clean. Suite added to package scripts and CI.

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_DISCOVERY_DIR=qa-tour/reference/batch2 npm run test:explore-discovery
```

## Coverage, deferrals and remaining work

The 71-destination inventory now has **25 partially worked live destinations, 2 verified preview replacements, 3 launch-deferred baseline destinations, and 41 other baseline-only destinations**. Equivalently, 27 destinations have bounded work/preview evidence and 44 do not. This is not an exhaustive action graph or a completion percentage.

Deferred destinations are a-35 Listing detail, a-37 Ride request and a-45 Sell an item. a-34 Market and a-36 Rides are counted **only as preview replacements**, never as implemented live flows.

Still pending: full People/profile/edit/block/moderation and account screens; every role/department/faculty/block/privacy combination; live remote pagination and realtime updates; full signed-in Search result → notice/post/file detail chains; successful physical-device DM delivery; every Create downstream composer/permission path; Search/People account changes during every mutation; native keyboard/file/camera/location/gestures/haptics; motion/optical parity and native background behavior; real auth/RLS/network failure audits. The component callbacks and intercepted RPCs do not certify those paths. Search does not add a global backend endpoint.

Three planned batches remain: People/accounts, remaining interactions, then integration/regression. Scope can expand if the action inventory reveals more work.
