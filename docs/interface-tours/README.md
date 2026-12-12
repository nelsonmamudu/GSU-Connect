# Executable prototype and current-app interaction tours

## Scope correction: three supplied simulations

The published prototype atlas covers **Original A only**. The user's archive also
contains **Refined** and **Original B**; neither is covered by that atlas or by the
current-app tour. Their **separate PDFs are now published and verified**:

- [Refined PDF](https://github.com/nelsonmamudu/GSU-Connect/releases/download/interface-tours-refined-b-2026-12-10/GSU-Connect-refined-interaction-atlas.pdf): 6,340 actual screenshots, 3,303 pages (273 MB).
- [Original B PDF](https://github.com/nelsonmamudu/GSU-Connect/releases/download/interface-tours-refined-b-2026-12-10/GSU-Connect-original-b-interaction-atlas.pdf): 6,216 actual screenshots, 3,143 pages (278 MB).

See [the Refined / B publication report](refined-and-b-publication.md) for download
links, validation and exact traversal boundaries, and [capture notes](refined-and-b.md)
for the execution method. Both declared queues finished with no pending jobs or
unwitnessed attempted edges. B also discloses 124 further GPA permutations beyond
the ten-action recipe boundary; this is not an exhaustive arbitrary state-space claim.

The two previously published books are separate from each other, not a prototype
design substituted for the running app:

- **Original A prototype interaction atlas** — executes `tests/reference/original-a.html` in Chromium, records registered destinations, then follows a bounded context/control graph. Includes the Pulse card overflow dots, chat/message/post menus, reactions, confirmations, forms, long press, context click, double click, scroll, action-rail reveal, sheet drag, and separate physical-touch examples.
- **Current-app interface tour** — fresh real-component captures of the nine existing tour chapters, plus changed navigation and supplemental interaction states. It uses an isolated local synthetic backend, never production accounts or production writes. The app source matches `origin/main` at `9e07537`; the working-branch merge is `f1de4c6`. Documentation helpers are separate from app behavior.

Download links, final counts, coverage and validation are in [the publication report](publication.md).

## Important interpretation

A screenshot records an outcome, including an unchanged, disabled, obstructed or failed outcome. It does **not** prove a backend/native capability works. In particular, the prototype simulates camera, attachments, authentication, attendance, sharing, ride requests and several success messages. The source's advertised camera hold-for-video has no corresponding recording hold handler.

The original Whisper overlay intercepts its three-dot button's pointer events. This is retained as an exceptional path, not silently patched. Long press provides a separately captured route to its menu. The Focus leave-confirmation can also sit below the full-screen focus cover, intercepting its Leave button; the failed physical click is retained. Some controls exposed by DOM enumeration are actually concealed under detail-screen chrome; their failed attempts must not be confused with independently verified product defects.

“Complete” traversal is relative to the documented equivalence and depth bound, not a claim to have enumerated every arbitrary string, every infinitely repeated message/course, every sequence of gestures, or every role/theme/network combination. Identical controls share a canonical graph across appearance, text-size, connection and data-mode variants; separate page-level loading/empty/error/offline fixtures and explicit offline send/submit outcomes document those environments without factorial replay. Early frames include immediate interaction/transition states; dedicated confirmation, composer, signup and gesture replays also record settled outcomes. Registry invocations, pending queue, capture exceptions and omitted/unverified cases are disclosed in the machine-readable coverage assets and the PDF appendix. Font/emoji fallback is the capture browser's rendering; external requests are blocked.

No production migration, manual deployment, Android release, or new feature implementation is implied by publishing these documents. A merged commit and a live deployment can serve different versions.

## Reproduce

Requires Node, `playwright-core`, a compatible Chromium, ImageMagick `convert`, and a Python virtual environment with `pypdf` (plus `pymupdf`/Pillow for validation). Generated screenshots and PDFs stay in ignored `qa-tour/`; only the refreshed historical app PDF is kept at its existing tracked location, `docs/interface-tour.pdf`. Larger books are release assets.

```bash
# Separate long-lived terminals, synthetic services only:
MOCK_PORT=54325 node qa-harness/mock-supabase.mjs
MOCK_PORT=54325 node scripts/serve-interface-tour.mjs

# Chromium environment where applicable:
export CHROMIUM_PATH=/path/to/chromium
export TOUR_OUT=qa-tour/current TOUR_BASE_URL=http://127.0.0.1:4180 MOCK_PORT=54325
node scripts/capture-app-tour.mjs
node qa-harness/capture-signup-final.mjs
node qa-harness/capture-tour-extras.mjs
node scripts/capture-app-tour-changed-controls.mjs

# Independent executable-prototype capture; no app/backend dependency:
node scripts/capture-prototype-tour.mjs
# Resume a checkpoint rather than redoing successful captures:
PROTOTYPE_RESUME=1 node scripts/capture-prototype-tour.mjs
node scripts/capture-prototype-gestures.mjs
GESTURE_ONLY=exceptions GESTURE_OUT=qa-tour/prototype-exceptions node scripts/capture-prototype-gestures.mjs
GESTURE_ONLY=environments GESTURE_OUT=qa-tour/prototype-environments node scripts/capture-prototype-gestures.mjs

# Finalization refuses a pending prototype queue unless explicitly allowed.
# CURRENT_ONLY=1 finalizes just the current-app report while traversal continues.
node scripts/finalize-interface-tour-reports.mjs
TOUR_OUT=qa-tour/current node qa-harness/shrink-shots.mjs
/path/to/venv/bin/python scripts/prepare-prototype-print-images.py qa-tour/prototype
PDF_PYTHON=/path/to/venv/bin/python node scripts/make-interaction-pdf.mjs \
  qa-tour/current qa-tour/release/GSU-Connect-current-app-interface-tour.pdf
PDF_PYTHON=/path/to/venv/bin/python node scripts/make-interaction-pdf.mjs \
  qa-tour/prototype qa-tour/release/GSU-Connect-prototype-interaction-atlas.pdf
```

The extended historical driver still contains legacy selectors. Its exceptions are retained and replaced by independent scenarios in `capture-app-tour-changed-controls.mjs`; a zero process exit alone is **not** evidence of full capture success. Inspect the final manifest and audit. `extra-*` IDs are run-local and should be compared by title/path, not assumed to represent the same old scenario.

For browser preview, the documentation host binds `0.0.0.0:4180`, accepts the preview proxy host and uses relative `/qa-backend` requests proxied server-side to the local fixture service. It injects no production URL/key.

## Publication transport

The capture sandbox could access the GitHub API but not `uploads.github.com`.
`scripts/publish-interface-tour-assets.py` therefore reconstructs SHA-256-verified
assets on a GitHub-hosted runner from temporary, unreferenced Git blob chunks.
The small upload manifest triggers the documentation-only workflow on this
working branch. The large PDFs are never committed to a Git tree. The workflow
publishes a draft only after its expected asset set, sizes and SHA-256 digests are verified
(eight assets for Original A/current app, seven for Refined/B),
uses no production credentials and leaves the Android release marked Latest.
The temporary chunks are not durable storage; the published release assets are.
