# Campus tools — large batch 1

10 December 2026 · Implementation and bounded component verification complete. **Not exhaustive live/device certification.**

Five tools handled in one batch: GPA calculator, study partners, Focus room, Library lifecycle, Calendar interactions. Existing product rules and backend services remain authoritative.

## Visual review

| Tool | Prototype comparison | 393px light | 320px dark / XL | 1280px desktop |
| --- | --- | --- | --- | --- |
| GPA | [Comparison](gpa-comparison.jpg) | [Capture](gpa-393.jpg) | [Capture](gpa-320-dark-xl.jpg) | [Capture](gpa-1280.jpg) |
| Partners | [Comparison](partners-comparison.jpg) | [Capture](partners-393.jpg) | [Capture](partners-320-dark-xl.jpg) | [Capture](partners-1280.jpg) |
| Focus | [Comparison](focus-comparison.jpg) | [Capture](focus-393.jpg) | [Capture](focus-320-dark-xl.jpg) | [Capture](focus-1280.jpg) |
| Library | [Comparison](library-comparison.jpg) | [Capture](library-393.jpg) | [Capture](library-320-dark-xl.jpg) | [Capture](library-1280.jpg) |
| Calendar | [Comparison](calendar-comparison.jpg) | [Capture](calendar-393.jpg) | [Capture](calendar-320-dark-xl.jpg) | [Capture](calendar-1280.jpg) |

Supplemental: [Focus completed with failed account sync](focus-completed-offline.jpg), [Calendar after RSVP cancellation](calendar-rsvp.jpg).

The screen content is synthetic. Except for the immersive Focus overlay, headers/navigation include explicit fixture controls. These are not signed-in application-shell screenshots; comparisons are reviewed design evidence, not pixel-diff measurements. Extra real fields/actions intentionally differ from simplified prototype controls.

## Implemented

- **GPA:** safe reset/roll confirmations; keyboard grades; 44px responsive controls; labelled numeric validation/targets; account-local draft isolation; loading protection; visible migration/save/copy failures and save retry; disclosed editable planning defaults.
- **Partners:** readable narrow rows; honest missing location/course count; public-profile notice; failure-retained typed course; pending form protection; course normalization/cap; keyboard scopes; global DM-open guard and late-unmount protection.
- **Focus:** correct mode-duration ring; usable nested picker above the full-screen modal; focus confinement and top-layer Back/Escape; leave unfinished session confirmation; no invented presence or streak-sync success.
- **Library:** guarded upload form with pinned Cancel; real presign/PUT/metadata path retained; offline read/error handling; announcement semantics; accessible preview with restored focus, Back, body lock and error feedback.
- **Calendar:** wrapping mobile entry cards; distinct non-overlapping 44px date targets; RSVP pending guard and announced error.

## Verification

`test:campus-tools`: **30 scenario subtests / 31 TAP tests passed.** Tests mount production components with isolated HTTP interception and real browser IndexedDB/downloads. Tested actual GPA save/migration retry, study-profile updates, DM opening failure and stale navigation, timer progress/completion, Library file validation/presign/PUT/approval queue and offline save/preview/download/remove, Calendar RSVP/month/pagination paths.

Shared timetable, prototype, Campus/notices, chat-info, thread, composition, Chats list, reduced-motion and touch-target regressions passed. Lint/static guards, foundation/storage/Focus/offline/GPA/schedule utility suites passed. Placeholder-config build and budget passed: **174.9 KB first-load JS / 29.7 KB CSS** (budget-script units). No production writes or deployment.

## Coverage and boundaries

**20 of 71** ledger destinations have implementation or bounded regression coverage; **51** remain baseline-reviewed only. This batch adds three previously untouched entries and deepens two already worked entries. **Four planned batches remain**: three feature batches plus final integration/regression.

Not certified here: complete signed-in routes/live refresh/auth/RLS; physical file pickers/keyboard/wake lock/background behavior; production uploads and storage quotas; Library deletion/review and large-media formats; successful account streak update; exhaustive roles/profile/search/offline/realtime permutations; concurrent-device/out-of-order GPA writes and all in-flight account/unmount races. A desktop simulated timer jump is not physical background-timer proof.

Full implementation ledger: [prototype-fidelity-plan.md](../../prototype-fidelity-plan.md). Destination inventory: [prototype-screen-coverage.csv](../../prototype-screen-coverage.csv).
