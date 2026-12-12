# Interface tour publication

**Scope clarification:** the published prototype PDF below covers **Original A only**.
It does not cover the archive's **Refined** or **Original B** simulations. The
current-app tour is also neither of those simulations. Their separate captures and
PDFs are now [published and verified](refined-and-b-publication.md) in a distinct release.

## Downloads

| Book | Contents | Download size | GitHub download |
| --- | --- | --- | --- |
| Original A executable prototype interaction atlas | **4,883 screenshot frames · 2,579 pages · 15 sections** | Approximately **212 MB** | [Download prototype PDF](https://github.com/nelsonmamudu/GSU-Connect/releases/download/interface-tours-2026-12-10/GSU-Connect-prototype-interaction-atlas.pdf) |
| Refreshed current-app interface tour | **155 screenshot frames · 99 pages · 9 chapters** | Approximately **12 MB** | [Download current-app PDF](https://github.com/nelsonmamudu/GSU-Connect/releases/download/interface-tours-2026-12-10/GSU-Connect-current-app-interface-tour.pdf) |

[Release and accompanying coverage assets](https://github.com/nelsonmamudu/GSU-Connect/releases/tag/interface-tours-2026-12-10). This is a separate documentation release, not a replacement for the Android release.

The prototype book is deliberately large: repeated interactions, unchanged/disabled outcomes, exceptional attempts and long-screen continuations were not replaced by invented renderings. Captions are abbreviated for print; the full recipes and exception records are in `prototype-coverage.json`. All screenshots come from actual browser execution.

## Prototype coverage

| Registered surface | Observed or invoked |
| --- | ---: |
| Screen renderers | **31 / 31** |
| Sheet renderers | **14 / 14** |
| Context-menu families | **4 / 4** |
| Entry/account gates | **10 / 10** |
| Live-input handlers | **6 / 6** |
| Action handlers | **102 / 104** |

- **4,112 unique canonical control/context edges attempted**, with **zero queued or unattempted edges** at completion under the documented equivalence and eight-interaction recipe-depth bound.
- **4,668 traversal frames**, plus **30** explicit gesture/form/appearance frames, **50** confirmation/completed-composer frames and **135** page-level loading/empty/error/offline frames: **4,883 total**.
- Includes Pulse post/Whisper overflow, own-post menu and deletion, incoming/own-message context menus, reactions, chat actions, physical touch swipe, pointer long press, context click, double click, sheet drag, input/selection, validation, completed signup, settled sign-in results, filled composer submissions, offline queue/reconnection and scenario-panel variants.
- Identical controls share a graph across appearance, text-size, connection and data modes. Page-level fixtures and explicit offline send/submit outcomes cover those environments separately; this is **not** a factorial replay of every environment, arbitrary string, infinite message/course addition or possible gesture sequence.
- Early traversal frames include immediate interaction/transition states. Dedicated replays also document settled important outcomes. Registered-surface observation is not a claim that every handler succeeded.

### Exceptions and limits are retained

There are **523 recorded exceptional attempts**: 521 interaction attempts, one screenshot timeout and one dedicated gesture/confirmation exception. This is **not 523 independently verified product defects**. The record includes hidden chrome exposed by DOM enumeration, stale/intermediate replay paths and source-obstructed controls. Superseded attempts remain visible rather than being silently discarded. The Filters capture timeout was followed by checkpoint recovery and capture of its stranded Education control.

Two important source limitations:

1. **Whisper three-dot button:** the original Whisper overlay intercepts pointer events. Its failed physical click and the working long-press route to the menu are captured; the source was not patched to make the screenshot pass.
2. **Focus Leave confirmation:** the full-screen focus cover can intercept the confirmation's Leave button. The blocked click is documented; `focusLeave` was not force-invoked to inflate coverage.

The other uninvoked action, `ACT.nav`, is a registered utility with no wired `data-act="nav:…"` UI control in this source. The advertised camera hold-for-clip also has no dedicated recording-hold implementation; its actual outcome is shown, not certified as recording.

Native camera/push, real uploads, production authentication, attendance/location, storage permissions, moderation delivery and multi-device/realtime behavior are **not certified** by a synthetic tour. Several prototype successes are explicitly simulated. Browser font/emoji fallback is retained.

Prototype source: `tests/reference/original-a.html`  
SHA-256: `03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.

## Current-app refresh audit

The previous manifest contained **150 frames**: 95 baseline screenshot IDs and 55 extended states. The refreshed book contains **155 frames**: all **95 baseline IDs** updated from new captures, plus **60 extended/changed-control frames**. No historical screenshot was carried forward. Four baseline IDs now refer to independently captured replacement paths rather than duplicating their images as extra frames.

| Old tour assumption | Current captured behavior |
| --- | --- |
| Visible conversation header dots on phones | **Chat info → Conversation options**; members/media and conversation settings are pushed Info sections. |
| Root chat search filters the current list | **Search chats and people → pushed campus-wide Search**, retaining Chats as the return owner. |
| Info Search always opens an in-thread matcher | Current mobile Info Search opens **global campus Search**; the legacy caption was replaced. |
| DM header opens a generic member-profile card | Captured **contact/conversation Info**; member profile/safety is a separate action. |
| Attachment actions are old menu items | Actual **Attach** sheet: Photo, Camera, File, Poll, Location, Contact, with **Share an event** separate. |
| Old photo/document draft selectors | Fresh independent local photo, View Once, document, Poll, Contact, event and Location outcomes. Nothing sent to production. |
| Old group name ID / no member selection | Current **Group Name** field, selected member, offline Create error and retained draft. |
| Floating Create hidden for screenshots | The real floating **Create** button remains in captures. Current Poll/Whisper/Notice/radar/event drafts are included. |
| Old settings/search labels | Updated Starred messages, profile/settings, calendar/focus, founder tools and current search paths. |

Nine obsolete-selector capture issues were superseded by independent successful scenarios and are preserved in the current coverage JSON's `captureAttemptIssues`. **Zero unresolved capture issues remain in the finalized app tour.** This does not certify native/backend functionality.

App source matches `origin/main` at `9e07537`, integrated into the working branch at `f1de4c6`, with the Explore subtitle restored to that upstream source. The real React components used a local synthetic backend with production requests blocked. No production migration or manual deployment was performed. A merged source revision and the currently deployed app can differ.

Runtime capture timestamps are preserved verbatim in the manifests; the documentation release uses the session's 2026-12-10 label.

## Validation

- Both PDFs opened and matched their planned page counts: **2,579** and **99**.
- **Every screenshot identifier** is present in PDF captions: 4,883 prototype and 155 app identifiers. A clipped prototype caption found during validation was corrected before publication.
- Every referenced original image was decoded/verified; PDF rendering also checked every print image for successful decoding.
- All chapter destination page numbers were checked against extracted PDF text; no blank pages were found.
- Representative cover, index, interaction, confirmation, long-screen, coverage and issue pages were rasterized and visually inspected.
- Capture/render JavaScript syntax checks, Python compilation and `git diff --check` passed. This was documentation/tooling validation, not a new production backend acceptance run.
- `docs/interface-tour.pdf` is the refreshed app book at its existing tracked location. The much larger prototype PDF remains a release asset, outside Git.

See [reproduction and interpretation notes](README.md), [PDF validation](pdf-validation.json) and [refresh audit](app-refresh-audit.json). SHA-256 checksums and full coverage JSON are included with the release.
