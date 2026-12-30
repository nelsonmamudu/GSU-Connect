# Browser suite fixes, second pass (2026-12-30)

Follow-up to `arena-browser-fix-20261230.md`, finishing the three remaining browser suites after the redesigned Home and live class check-in landed.

## App fixes

- `src/components/shell/PulseView.tsx`: Home Campus passes `visibleNotices` (the department/school filter) to `HomeCampusStream`, so a notice scoped to another department never appears on a student's Campus tab.
- `src/components/CampusView.tsx`: the location pre-prompt renders before `StudentCheckinPage` for live code entry, so the prompt is reachable and not covered by the check-in screen.
- `src/lib/offlineMessages.ts`: `OFFLINE_WORKSPACE_MESSAGE` now uses the single shared `OFFLINE_MESSAGE`, matching `friendlyWorkspaceError` and the offline-cases unit test.

## Tests updated for the redesign and soft delete

- `tests/pulse-roots-browser.test.mjs`: uses the `Home sections` tablist with For You / Connections / Campus, checks the Connections empty state and Campus notice scoping, keeps feed-order and composer checks.
- `tests/campus-notices-browser.test.mjs` + `tests/fixtures/campus-notices.jsx`: live check-in fixture answers `list_active_class_checkin_sessions`, `submit_class_checkin` and `get_my_attendance_overview`; tests cover opening a live session, wrong-code rejection, successful check-in, and ignoring legacy local-only keys.
- `tests/integration-browser.test.mjs`: deep-link sign-in through LoginLookup, Home tab label, report-done sheet, local reshare mark in detail, PATCH soft delete responses, and fresh fixture state after deletion.

## Local verification

- `npx tsc --noEmit -p tsconfig.json` passed.
- `npm run lint`, `npm run build`, `npm run check:budget` passed.
- All 33 unit scripts from CI passed, including `test:offline-cases` and the extra tsx/push-send tests.
- Locally green browser suites: pulse-roots, campus-notices, integration (32/32), plus the suites fixed in the first pass.
