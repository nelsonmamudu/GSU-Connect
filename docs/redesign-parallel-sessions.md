# Running the redesign in parallel sessions

Written 2026-12-26, at commit `4ae1c36c` (branch `arena/60864f85-gsu-connect`),
because one session is slow: a pass is 8–14 rows of build + capture + sheet +
note, and the atlas has **667 design screens in 22 chapters** with roughly 600
rows still to build. This is the plan for splitting that across sessions without
them stepping on each other, and the text to paste into each new one.

---

## 1. The answer: four build sessions now, six at the very most

| Session | Cluster | Design screens | Source it owns |
|---|---|---|---|
| **A** | Chapter 02, rows 35–60 (proof, vouch, pending, legal, expiry) | 26 | `src/components/auth/**`, `src/components/AuthScreen.tsx`, `src/components/legal/**` |
| **B** | Chapter 04 remainder, then Chapter 05 (posts & comments), then 06 (anonymous) | 34 + 21 + 24 | `src/components/shell/PulseView.tsx`, `src/components/PostScreen.tsx`, `src/components/ConfessionsView.tsx`, `src/components/AnonymousComments.tsx` |
| **C** | Chapter 11 · Chats | 64 | `src/components/ChatsView.tsx`, `src/components/chats/**` |
| **D** | Chapter 12 · Campus hub, then Chapter 13 · class check-in | 44 + 9 | `src/components/CampusView.tsx`, `src/components/checkin/**`, `src/components/campus.css` |
| *queue* | **E** 07 Create + 08 Moments + 09 Explore · **F** 10 Fun + 14 Market · **G** 15 Profile + 16 Notifs + 17 Settings · **H** 19 Admin + 20 Staff + 21 Partners + 22 Android | 82 · 91 · 87 · 99 | see the same rule: one cluster, its own files |
| **this session** | integrator — merges, budget, captures, sheets, PDF, Drive | — | published artifacts |

Four, and not eight, for four concrete reasons:

1. **Shared files.** Every chapter touches `src/App.tsx` (its door), `src/config/features.ts` (its switch), `supabase/migrations/` (its number) and `comparison/design-vs-app/build.py` (its row notes). Four disjoint clusters keep those conflicts to one-liners; eight make the merge queue the bottleneck instead of the builds.
2. **The 200.0 KB first-load ceiling is global.** Every session's work lands in the same bundle. This branch already lost a day to a `?screen=` door that cost 2.2 KB by changing how rolldown grouped chunks (`7e5e32ac` → `4ae1c36c`). Each merge gets re-measured; the more in flight, the more often that bites.
3. **One PDF, one version.** Drive `1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS` is a single file at **v145**. Two sessions publishing means two writers on one document and a version history nobody can read.
4. **Diminishing returns.** At 4 sessions a wave is ~40 rows; ~600 rows left is ~15 waves. At 6, ~60 rows and ~10 waves, but each wave costs more merge and re-verification time, and two of the six would be blocked waiting for design frames more often than not. Six is the ceiling, not the target.

**Pass discipline** (this is what makes it faster, more than the session count): one
pass = 8–14 rows, built, captured, sheeted, noted, gates green, **one commit, one
PR, then stop and report**. A session that tries to finish a whole chapter before
committing produces a week-long branch that cannot be reviewed or merged.

---

## 2. Two things had to be fixed first — done in this commit

Both were "the previous session's `/tmp` is gone" problems, and both blocked every
new session:

- **`comparison/tools/signup/renderer/src/` is now committed** (1.8 MB: the atlas
  screens, kit, CSS and images). Before this, `renderer/shot.tsx` imported
  `./src/index.css` and `./src/screens` that were not in the repo, so no session
  could render a design frame and every chapter past Chapter 02 was unbuildable.
  Verified by rendering `chats-list`, `campus-today` and `home-foryou` from the
  committed tree.
- **`comparison/design-vs-app/build.py` reads the repo's `dump.json`** instead of
  `/tmp/fin/dump.json` (same 667 screens, same ids; `/tmp` kept as fallback). The
  PDF now builds from a fresh clone with no `/tmp` state.
- **The renderer's `vite.config.ts` and `package-lock.json` are tracked.** They
  were ignored as "per-machine scratch", which quietly made every frame unstyled
  outside the one machine that had them: no config means no tailwind plugin, and
  `shot.html` then serves the atlas stylesheet raw (32 KB instead of 150 KB,
  unlabelled coloured bars instead of a design). Verified from a clean clone with
  `npm ci`: `su-proof` comes back byte-identical to the styled frame.

---

## 3. What to send each new session

Create the session, then send **the paste block, then that session's card**. Both
are below. The block is deliberately short: the detail lives in the repo, which
the session has after the first three commands.

### The paste block (identical for every session)

```
You are one of four parallel sessions building GSU Connect to its design.

Get the state first, then read before you touch anything:
  git fetch origin arena/60864f85-gsu-connect
  git merge --no-edit origin/arena/60864f85-gsu-connect
  npm ci
  bash comparison/tools/signup/install-chromium.sh
  npm run dev -- --port 3002

Read, in this order:
  docs/redesign-parallel-sessions.md        the rules and your card
  comparison/tools/signup/README.md         the capture kit and its snags
  comparison/design-vs-app/auth/README.md   a finished chapter's write-up

Your card: [paste the card below]

Ground rules, because they decide whether your work can merge:
- Every capture comes from the running app at 375 and 320, light and dark, from
  the real components with real callbacks. Nothing is a drawing of a screen.
- Design frames render from the repo: `cd comparison/tools/signup/renderer &&
  npm ci && npx vite --port 3111 --host 0.0.0.0` in one shell, then
  `node comparison/tools/signup/design2.mjs <design-id>` from the repo root.
  Never invent a frame.
- Do not touch files outside your card's source list, and do not raise either
  bundle ceiling. First load must stay under 200.0 KB: anything a chapter adds to
  the entry is a bug unless it is already loaded or lazy.
- One pass: 8-14 rows, then commit, push, open a PR and stop. Do not merge your
  own PR, and do not rebuild or upload the Drive PDF — that stays with the
  session that owns the document.
- Report back with: the rows finished, what you changed in the app, what is not
  built and why, and the numbers (budget, gates, palette).
```

### Card A — Chapter 02, rows 35–60

```
Chapter 02 · Sign in & Sign up, the 26 rows still open: 35 su-proof, 36
su-proof-camera, 37 su-proof-review, 38 su-vouch-pick, 39 su-under18, 40
su-invite, 41 su-invite-bad, 42 su-pending, 43 su-rejected, 44 su-moreinfo, 45
su-edit-waiting, 46 su-approved, 47 su-under16, 48 su-vouch-wait, 49
su-vouch-declined, 50 su-staff-email, 51 su-staff-email-expired, 52
legal-contents, 53 legal-privacy, 54 legal-guidelines, 55 su-failed, 56
pw-expired, 57 pw-done, 58 terms-new, 59 recovery-later, 60 acct-expired.

Rows 1-34 are built, captured and noted; read
comparison/design-vs-app/signup/app/ and the CURATED notes for them before you
start, so 35 onwards matches the chapter's own conventions (the dark ink
departure, 30 px titles, 18 px radii). Continue the existing `?signup=` door and
the ROWS table in comparison/tools/signup/batch-rows.mjs — append rows 35-60,
do not renumber the ones already there.

Files you own: src/components/auth/**, src/components/AuthScreen.tsx,
src/components/legal/** (new), the signup rows of build.py's CURATED,
comparison/design-vs-app/signup/**.

First pass: 35-41 (proof of enrolment, vouch, under-18, invite). Report the same
way the chapter reports: one row per capture, four states each.
```

### Card B — Chapter 04 remainder, 05, 06

```
Chapter 04 · Home, then Chapter 05 · Posts & Comments, then Chapter 06 ·
Anonymous.

Chapter 04 is the one already half-built: 43 rows (design 69-111), 9 shipped,
34 written down as not built or partly there in build.py's notes. Start by
closing those 34 — the notes name them, and several are duties, not decoration
(the self-harm branch of the report sheet is the first of them: today every
reason is a plain row).

Then Chapter 05 (21 screens) and Chapter 06 (24) on the same shell.

Files you own: src/components/shell/PulseView.tsx, src/components/PostScreen.tsx,
src/components/ConfessionsView.tsx, src/components/AnonymousComments.tsx,
src/components/MomentsStrip.tsx, src/components/ShareSheet.tsx, the home/post/
pulse rows of build.py, comparison/design-vs-app/home|feed/**, design frames from
the atlas (home-foryou, home-following, post-*, conf-*).

First pass: the six Chapter 04 rows whose notes say "not built" that are cheapest
and most visible. Watch the first-load budget: PulseView is 6% of the entry.
```

### Card C — Chapter 11, Chats

```
Chapter 11 · Chats, 64 design screens: chats-list, chats-unread, chats-archived,
chat-swipe-actions, chats-search, request-open, and the rest of the flow
(chat-thread, chat-media, chat-info, group-*, voice notes, starred, archived).
List your own ids with:
  python3 -c "import json;d=json.load(open('comparison/tools/signup/dump.json'));[print(s['id'],s['title']) for s in d['screens'] if s['flow']=='chats']"

Nothing in this chapter has been built to design yet, so you set the pattern:
read the design frames, build the screen in the app's own components, give it a
door so a capture can open it directly, and write the chapter README as
comparison/design-vs-app/chats/README.md (copy the shape of auth/README.md).

Files you own: src/components/ChatsView.tsx, src/components/chats/**,
comparison/design-vs-app/chats/** (new), the chats rows of build.py.

First pass: the six list-level screens (chats-list → request-open) at 375/320
light/dark, with a `?chat=` door that opens the list in each state.
```

### Card D — Chapter 12, Campus hub, then Chapter 13

```
Chapter 12 · Campus Hub (44 screens: campus-today, class-radar, campus-offline,
timetable-day, class-add, gpa, repository, results, deals, deadlines, focus,
library...) then Chapter 13 · class check-in, where 7 of 16 are already built and
captured under comparison/design-vs-app/checkin/.

Note what the design means by Campus, because two things share the name: the
bottom-tab Campus is the toolbox dashboard; the Campus tab inside Home (Chapter
04's territory, not yours) is a stream of what offices post. Do not merge them.

Files you own: src/components/CampusView.tsx, src/components/checkin/**,
src/components/campus.css, src/components/GpaCalculatorScreen.tsx,
src/components/RepositoryView.tsx, src/components/CalendarView.tsx,
src/components/AttendanceScreen.tsx, the campus/checkin rows of build.py,
comparison/design-vs-app/campus/** (new).

First pass: campus-today and class-radar, at both widths and both themes, with a
`?campus=` door. Keep the door lazy — CampusView is already a chunk in the first
load and the budget has 0.1 KB of room in an env build.
```

### Cards E–H (send when a session frees up)

- **E — Chapter 07 · Create (40), then 08 · Moments, Notices & Clips (25), then 09 · Explore & Search (17).** Owning `CreateSheet.tsx`, `CreateGroupModal.tsx`, `MomentsStrip.tsx`, `SearchScreen.tsx`, `AnnouncementsView.tsx`, `NoticeDetailScreen.tsx`.
- **F — Chapter 10 · Clash, Daily Drop, Streaks & Wrapped (37), then 14 · Marketplace, Ride Share & Events (54).** Owning `StreakCard.tsx`, `LeaderboardCard.tsx` and new `src/components/market/**`. Both are largely new screens: propose the switch keys before building.
- **G — Chapter 15 · Profile & Identity (36), then 16 · Notifications & Widgets (12), then 17 · Settings & Safety (39).** Owning `ProfileView.tsx`, `PersonProfileScreen.tsx`, `EditProfileSheet.tsx`, `SettingsView.tsx`, `NotificationCentre.tsx`, `SavedScreen.tsx`, `RolesView.tsx`.
- **H — Chapter 19 · Admin & Management (56), then 20 · Lecturer & Office Tools (26), then 21 · Sponsors (12), 22 · Android (5).** Owning `AdminView.tsx`, `ReviewView.tsx`, `StaffVerification.tsx`, `RolesView.tsx`, `android/**`. Android is last: it re-checks what the others built.

---

## 4. The rules the sessions must keep (the long form)

### Truth
- **The design frame is the design.** Frames come from the atlas renderer in the repo (`design2.mjs`), 780 × 1688 = 390 × 844 at 2×, with a device bezel drawn *inside* the canvas: read left margins, ink widths and vertical rhythm off the frame, never the right margin (that is the crop) and never the frame width as a screen width.
- **The app capture is the proof.** Every shipped row is four captures — 375 and 320 wide, light and dark — taken from the running app with the real component, real copy and real callbacks. A mock, a static HTML copy or a "close enough" hand-drawn state is a defect, not a placeholder. 320 px has no design frame; judge it only for clipping and overflow against its own 375 capture.
- **Say what is not built.** A row that is not built goes into `build.py`'s note as *not built* or *partly there* with the reason. Guessing a row is how the same screen shipped as eight different rows once (see the `batch-rows.mjs` byte-identical guard).

### The doors
A capture needs a way to open one screen without walking the flow. The pattern is
one query-string door per chapter — `?screen=` for rows 1–14, `?signup=` for
15–60 — rendering the real components with no-op callbacks, with the address kept
in step so a reload lands where you were. **A door is not free**: it must be a
lazy chunk, and its imports must already be in the first-load graph, or the
bundler will hoist shared modules into the entry and cost 40–50 KB. Measure after
adding one (`BUNDLE_BUDGET_MODE=plain npm run check:budget`), and if it does not
fit, say so instead of raising the ceiling.

### The gates (all four, before every PR)
```bash
rm -rf dist && npm run build && BUNDLE_BUDGET_MODE=plain npm run check:budget   # 200.0 KB
npm run test:palette                                                           # 17/17
CJ=comparison/tools/signup/.cache/chromium.json
CHROMIUM_PATH=$(node -p "require('./$CJ').executablePath") \
LD_LIBRARY_PATH=$(node -p "require('./$CJ').ldLibraryPath||''") npm run test:gates   # 12/12
npm run lint                                                                   # git add new files first
```

### Database and switches
- New migration: next free number (**`20261340`** today, check before you write), with its `_down.sql` in `supabase/rollbacks/`. Written, not applied — say so in the PR body.
- New feature: one key in `src/config/features.ts`, `atLaunch: false` unless it genuinely ships, a seed row if the list test needs it, and a test that proves the dark state is invisible (no tab, no tile, no deep link, no push type, and the server refuses the write).
- Never delete a screen, a switch or a table to make a row easier.

### Files, ownership and hand-back
- One cluster, its own files (table in §1). Do not edit another chapter's directory, `src/App.tsx` beyond your one door, `src/index.css` beyond your own tokens, or `src/lib/**`.
- Shared chokes: `App.tsx`, `config/features.ts`, migrations, `build.py`. Keep your hunk small, append rather than reorder, and expect a trivial conflict.
- One pass → one commit → one PR → stop. Report rows, what changed, what is not built, and the four numbers.
- The integrator session (this one) merges PRs in order, re-measures the budget after each merge, rebuilds the sheets and the PDF, and publishes the Drive version. **Chapter sessions never upload the PDF.**
