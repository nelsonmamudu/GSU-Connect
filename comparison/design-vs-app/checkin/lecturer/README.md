# Chapter 13 — lecturer side (screens 384, 390, 391, 392, 393, 385, 386, 395) and the admin screen

Captured from the running app with a mocked backend (`/tmp/shot-lecturer.mjs`), the
same harness pattern as the rest of `comparison/design-vs-app`. Every screen is
shown at 375 px and 320 px, light and dark.

| # | File | Design | What to look at |
|---|------|--------|-----------------|
| 01–03 | `0{1,2,3}-start-*` | 384 / 390 | One class row (green code icon, `CSC 301`, course title · venue · time, chevron), one *Open for* row, then verification: *Rotating code* (on, not switchable) and the GPS switch with its single *Radius* row. *Start session* pinned, full width. The whole sheet fits at 375 and 320 without scrolling. |
| 04–06 | `0{4,5,6}-live-*` | 391 | No title bar and no close button: *End* left, `CSC 301 · live` centred in lowercase, projector control right. Ring, code, `New code in Ns`, the count card and the flag shortcut underneath. At 320 the projector control drops to its icon. |
| 07–09 | `0{7,8,9}-roster-*` | 393 | No title bar: back chevron and `Roster · 62` left, *End* right, tabs beneath. Present / Flagged / Absent with counts and a timestamp per row. |
| 10–11, 28 | `1{0,1}-flagged-*`, `28-flagged-320` | 393 / 385 | The same screen on the flagged tab: what the flag was (far, location off, second device), distance, *Accept* / *Refuse*. No helper sentence above the rows. |
| 12–13, 29 | `1{2,3}-end-*`, `29-end-320` | 392 | A centred glass dialog over the dimmed, blurred sheet — icon, `End this session?`, the real count line, *Keep open* (grey) and *End now* (red-tinted) side by side. |
| 14–16 | `1{4,5,6}-courses-*` | admin | *Courses and lecturers*: the department's assignments with *Remove*, then code, level and the staff picker. |
| 17 | `17-start-class-picker-light` | 390 | The class picker: this lecturer's assigned classes, including the one that is not on today's timetable. |
| 18 | `18-start-open-picker-light` | 384 | *Open for* → 5, 10, 15, 20, 25, 30 minutes. |
| 19–21 | `19-*`…`21-reports-*` | 386 | Header is the back chevron and *Attendance reports* only, centred, no department line. Past sessions, newest first, each with date, course and present / late / absent; at 320 that second line wraps whole ("18 absent" never splits). The card carries a small *This session* label, the session line, *Send a warning* as a small tinted pill with a bell, then "18 students were absent." *Download class list* is a full-width pinned button at the foot of the sheet, not in the card. |
| 22–24 | `22-*`…`24-report-*` | 395 | Per-course report, no subtitle line: session count, average percentage, one bar per session shaded oldest-lightest to newest-darkest with rounded tops (heights still the real percentages), and *Needs attention* listing only the students under 75%. Export is the round glass icon button in the header, so the title never truncates at 320. |
| 25–27 | `25-*`…`27-warning-*` | 386 | The confirm step: who it goes to, the message with its 3–280 counter, *Keep it* and *Send now*. Nothing is sent until the tap on *Send now*; the tap calls `notify_class_checkin_absentees`. |

The entry point is the lecturer *Attendance reports* row on Campus, behind the
`class_checkin` switch and the lecturer/admin role.

## Projector

`../projector/` holds screen 394: black screen, `CSC 301 · CHECK IN`, the giant
green code, the QR code, and `gsuconnect.com/live · New code in Ns` in the footer.
The QR was decoded from the rendered screenshot, not assumed:

```
$ node /tmp/qrcheck/decode.mjs comparison/design-vs-app/checkin/projector/01-projector-light.png
https://gsuconnect.com/live?c=CSC%20301
```

That is the deep link plus the current code, so a student who scans it lands on the
check-in entry with the class already filled in. The code and the ring refresh every
20 s off the same rotation the student screen uses; the screen is kept awake with a
`wakeLock` while it is open, and the exit control appears on tap (also Escape and the
Android back gesture).

## Not built in this chapter (post-launch)

Deliberate, so it is not forgotten:

- the per-student record row from design 386 (tap one student to see every class
  they attended) — the session list plus the course report covers the need for now;
- *Send a shout-out* from design 386 — the bulk warning to absentees is the launch
  need, praise can wait.

## Geolocation is allowed now (was a conflict)

The site used to send `Permissions-Policy: camera=(self), microphone=(self), geolocation=()`.
A policy of `geolocation=()` blocks the Geolocation API for the origin, so with it in
place every check-in came back as "location off" even on a phone with GPS and the
permission granted. Fixed in both places:

- `vercel.json`: `geolocation=(self)` — same-origin pages may ask, and nothing else in
  that header changed.
- `android/app/src/main/AndroidManifest.xml`: `ACCESS_FINE_LOCATION` and
  `ACCESS_COARSE_LOCATION` added. Capacitor 8's `BridgeWebChromeClient` asks Android
  for these at the moment the page calls `navigator.geolocation`, so no plugin is
  needed, and the app's own pre-prompt stays the only place the user is asked.

`tests/class-checkin.test.ts` asserts the header value and both manifest entries, and
checks that a returned position comes back as `granted` rather than `off` (a refused
one still resolves to `denied`, which is a flag, never a gate).

**The two manifest permissions only reach phones in the next release APK build.** An
already-installed app keeps its old manifest until it is rebuilt and updated, so on
today's install a granted permission still cannot produce a fix — the check-in goes
through with a location-off flag, exactly as before.
