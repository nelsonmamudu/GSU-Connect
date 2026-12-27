"""Builds the design-vs-app comparison: every one of the 667 design screens, one row
each, beside the app screen that does the same job today (or the switch that hides
it, or nothing yet).

Run from the repo root:  python3 comparison/design-vs-app/build.py out.html

Inputs
  comparison/tools/signup/dump.json      the final design atlas (667 screens, 22 flows)
                                         (/tmp/fin/dump.json is the fallback)
  comparison/phone-7way/manifest.json    the app as it is today (508 screens, 10 sections)
  src/config/features.ts                 the switch registry (which screen hides behind what)
  /tmp/cmp/thumbs/<design-id>.jpg        200 px design thumbnails
  comparison/phone-7way/shots, /tmp/cmp/athumbs   app thumbnails

Pairing rule: a design screen is paired with the app screen of the same name in the
section that does that job, when the names match strongly (0.68 on shared words).
A pair is a proposal to confirm while building a chapter, never a claim of parity.
Anything weaker is work: the row says "new" and names the nearest area in the app.

A finished chapter replaces that row's guess with a curated one: the verdict and the
note come from CURATED, and the app screenshot may be a file in this repo
(comparison/design-vs-app/<chapter>/...), so the row shows the screen as it ships.
After a screen is finished and pushed, rebuild this PDF and replace the content of the
Drive copy ("Design against the app.pdf", id 1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS) with
it — same file id, no new document.
"""
import json, os, re, sys, html, collections

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# The atlas dump: the repo's copy first, so a fresh session needs no /tmp.
_ATLAS = f'{ROOT}/comparison/tools/signup/dump.json'
D = json.load(open(_ATLAS if os.path.exists(_ATLAS) else '/tmp/fin/dump.json'))
SCREENS = D['screens']
BYID = {x['id']: x for x in SCREENS}
FLOWS = {f['id']: f for f in D['flows']}
APP = json.load(open(f'{ROOT}/comparison/phone-7way/manifest.json'))['items']
APPBY = {i['id']: i for i in APP}
APPB = APPBY
OUT = sys.argv[1]

DSHOT = '/tmp/cmp/thumbs'
ASHOT = '/tmp/cmp/athumbs'

SECTIONS = list(dict.fromkeys(i['section'] for i in APP))
SEC_SHORT = {
    'Welcome, sign in and sign up': 'Welcome and sign-up (32)',
    'Account gates and first-run prompts': 'Account gates (20)',
    'Pulse, posts and moments': 'Pulse and posts (68)',
    'Chats': 'Chats (88)',
    'Chat media, info and groups': 'Chat media and info (45)',
    'Campus tools': 'Campus tools (71)',
    'Explore, search, notifications and create': 'Explore and notifications (43)',
    'Profile and settings': 'Profile and settings (59)',
    'Staff tools': 'Staff tools (41)',
    'Dark mode, loading, empty, offline and errors': 'States, dark and offline (41)',
}

# The switch registry, read as data: design screen id -> feature key.
REGISTRY = []
_feat = open(f'{ROOT}/src/config/features.ts').read()
for key, body in re.findall(r"\n  (\w+): \{(.*?)\n  \},", _feat, re.S):
    m = re.search(r"screens: \[(.*?)\]", body, re.S)
    labels = re.search(r"label: '([^']+)'", body)
    launch = 'atLaunch: true' in body
    REGISTRY.append({
        'key': key,
        'label': labels.group(1) if labels else key,
        'on_at_launch': launch,
        'screens': re.findall(r"'([^']+)'", m.group(1)) if m else [],
    })
SWITCH_OF = {}
for f in REGISTRY:
    for sid in f['screens']:
        SWITCH_OF.setdefault(sid, f['key'])
FEAT = {f['key']: f for f in REGISTRY}

# ---------------------------------------------------------------- pairing
FLOW_SECTIONS = {
    'onboard': ['Welcome'], 'auth': ['Welcome'], 'setup': ['Account'],
    'home': ['Pulse'], 'post': ['Pulse'], 'pulse': ['Pulse'],
    'create': ['Pulse', 'Explore'], 'moments': ['Pulse'], 'explore': ['Explore', 'Profile'],
    'chats': ['Chats', 'Chat media'], 'campus': ['Campus'], 'checkin': ['Campus'],
    'profile': ['Profile'], 'notifs': ['Explore'], 'settings': ['Profile'],
    'states': ['Dark mode'], 'admin': ['Staff'], 'staff': ['Staff'],
    'fun': [], 'market': [], 'partners': [], 'android': [],
}
STOP = {'the', 'a', 'an', 'of', 'in', 'to', 'and', 'your', 'you', 'my', 'is', 'on', 'at',
        'for', 'with', 'or', 'up', 'it', 'this', 'that', 'from', 'by', 'as', 'be', 'how',
        'what', 'when', 'who', 'one', 'after', 'before', 'not'}


def toks(t):
    t = t.lower().replace('\u2019', "'")
    t = re.sub(r'·\s*scrolled\s*\d+', '', t)
    t = re.sub(r"'s\b", '', t)
    t = re.sub(r'[^a-z0-9]+', ' ', t)
    out = []
    for w in t.split():
        if w in STOP:
            continue
        if len(w) > 3 and w.endswith('s') and not w.endswith('ss'):
            w = w[:-1]
        out.append(w)
    return set(out)


def similarity(a, b):
    if not a or not b:
        return 0.0
    s = len(a & b) / len(a | b)
    if a <= b or b <= a:
        s += 0.15
    return min(s, 1.0)


PAIRS = {}
for scr in SCREENS:
    if scr['flow'] in ('fun', 'market', 'partners', 'android'):
        continue
    prefixes = FLOW_SECTIONS.get(scr['flow'], [])
    best, best_it = 0.0, None
    want = toks(scr['title'])
    for it in APP:
        if not any(it['section'].startswith(p) for p in prefixes):
            continue
        sc = similarity(want, toks(it['title']))
        if sc > best:
            best, best_it = sc, it
    if best_it is not None and best >= 0.55:
        PAIRS[scr['id']] = (best_it['id'], round(best, 2))

# Curated rows: where I have already checked the design against the app by eye.
# (design id, app id or None, verdict, note)
A = '/comparison/design-vs-app/checkin/app/'

CURATED = [
    ('home-foryou', 'C-001', 'Rebuild', 'Same job, new skin. The app has one feed; the design puts three tabs above it.'),
    ('home-following', None, 'New', 'No Connections tab exists. New tab, new empty state.'),
    ('home-campus', None, 'New', 'The third tab inside Home is official content: verified notices, class-group updates and deadlines, dressed as content. The app has no such stream — notices live inside the Campus tab, which is the tools dashboard. Two different places, and they must not be merged.'),
    ('home-foryou-anon', 'C-036', 'Rebuild', 'Anonymous posts exist, but not the indigo card, the mask label or the one-in-six rule.'),
    ('home-loading', 'J-031', 'Rebuild', 'A spinner sits in the feed today; the design wants a skeleton in the shape of the content.'),
    ('home-refresh', None, 'Extend',
     "The indicator now carries the design's own content: a green GSU mark over 'Updating the gist…' while the reads are out, 'Release to update' at the threshold and 'Pull to update' below it, in place of the chevron. What is not done is where it sits: it is still mounted at the top of the stage, so the frame catches it clipped against the right edge and over the tab row instead of as the design's inline row under the tabs, inside the feed. The captures in this document are the new ones; the row stays open until the indicator is moved into the feed and re-shot."),
    ('home-newposts', None, 'Extend',
     "Already in the app, verified in source rather than shot: PulseView counts posts that arrive while the reader is below the fold and turns the scroll-to-top control into 'N new posts', clearing the count when the top comes back into view. Not captured in this pass because a frame needs new content to arrive mid-session; the difference from the design (a floating pill with the count under the tabs) is stated from the code, not the capture."),
    ('home-reactions', 'C-012', 'Extend', 'Like and unlike exist. The design adds five campus reactions on long-press.'),
    ('home-like-burst', None, 'Extend',
     "Partly built this pass. The burst exists in the app — seven particles (three like-pink, two brand-green, two gold) leave the heart on a ring as it lands, driven through the Web Animations API so the stylesheet budget does not move, and honouring prefers-reduced-motion. The capture did not land: the double-tap target selector picked the Create control and opened the camera instead of a post's photo, so there is no frame of the burst. Row not finished."),
    ('post-menu', '/comparison/design-vs-app/home/app/78-menu-sheet.png', 'Extend',
     "Shot to design p.78 at both widths and both themes, with Mute in it. The sheet reads Open full post, Share post, Copy link, Mute this person, Not interested, Report post; Mute writes a device-level mute (lib/postMute) that takes that person's posts out of the discovery feed and flips the row to Unmute on the next open, and Not interested still hides one post for the session. Difference kept: the row says 'Mute this person' rather than the design's 'Mute <name>' when the sheet is opened from a Whisper, whose author is not named; on a named post it prints the name. Open: no Block in this sheet (row 83)."),
    ('post-own-menu', None, 'Extend',
     "Partly built. A student can now delete their own post — the delete action and its confirm were previously reachable only by a moderator — and the confirm itself is row 98. Not built: Edit, Pin and Turn off comments, so the design's own-post menu is still three rows short, and the capture of the owner's menu did not land (the composer flow the capture drives did not open its field). Row open."),
    ('share-sheet', 'C-015', 'Rebuild', 'Chats first, then WhatsApp, then copy. The app leads with the system sheet.'),
    ('report-reasons', 'C-020', 'Rebuild', 'Same job. The design adds the self-harm short cut.'),
    ('report-selfharm', None, 'New', 'Self-harm continues to “Anything else?” today. The design opens Get help now at once.'),
    ('report-done', 'C-022', 'Rebuild', 'The app says “Report sent”. The design adds what happens next and Mute/Block.'),
    ('block-confirm', None, 'New', 'Blocking lives in Settings only; there is no confirmation screen.'),
    ('home-offline', 'J-012', 'Rebuild', 'Offline screens exist. The design keeps the cached feed readable instead of a full stop.'),
    ('home-poll', 'C-031', 'Rebuild', 'Polls exist. Live bars, the lock until you vote and Final results are new.'),
    ('poll-before', 'C-031', 'Rebuild', '“Results hidden until you vote” is new behaviour.'),
    ('poll-final', 'C-032', 'Extend', 'The voted state exists; “Final results” and the locked bar do not.'),
    ('post-multi', None, 'New', 'The app posts one photo. Up to 10, swiped, with a count chip, is new.'),
    ('post-video', None, 'New', 'No video posts today: video only lives inside a Moment. Poster-first is new.'),
    ('post-voice-text', 'C-051', 'Extend', 'Voice posts exist in Anonymous only; the feed card and the big-type text card are new.'),
    ('post-cards', 'C-033', 'Extend', 'Event cards exist. One card family for notice, deal, item, file and reshare is new.'),
    ('reshare-sheet', 'C-014', 'Rebuild', 'The two arrows open Share today. The design asks how you want to reshare first.'),
    ('reshare-quote', None, 'New', 'Quote-reshare does not exist.'),
    ('post-reshared', None, 'New', 'No reshared post in the feed today.'),
    ('home-sponsored', None, 'Rebuild', 'No sponsored posts; this row waits on the sponsored_posts switch.'),
    ('home-empty-following', 'C-054', 'Rebuild', 'There is an empty feed. The design one is written with humour and one call to action.'),
    ('post-hidden', 'C-019', 'Keep', 'Already collapses to a line with Undo. Behaviour is right; the look follows the new tokens.'),
    ('home-hashtag', None, 'New', 'No hashtag pages.'),
    ('home-dept', None, 'New', 'Departments have notices (F-043) but no community page, members or menu.'),
    ('dept-members', None, 'New', 'Part of the same new page.'),
    ('dept-menu', None, 'New', 'The one dead button from the final check: it now opens this.'),
    ('today-states', 'F-004', 'Extend', 'Campus has “Another day”. The Today card on Home is new, with five day states.'),
    ('feed-exam-mode', None, 'New', 'No exam-season feed.'),
    ('feed-ends', 'J-023', 'Extend', 'One empty feed exists. Four different endings is new.'),
    ('feed-order', None, 'New', 'No sort control on the feed.'),
    ('home-pending', None, 'New', 'Account-in-review screens exist at sign-up, not inside Home.'),
    ('report-details', None, 'New', "Not built. The report sheet names the chosen reason and asks for confirmation, then sends; there is no details step, no 'Anything else?' field and no attachment. The design's add-details screen therefore has no counterpart in the app, and row 81's self-harm branch feeds the same sheet rather than a help screen."),
    ('post-detail', '/comparison/design-vs-app/home/app/113-detail-sheet.png', 'Extend', "Shot to design p.113: the post detail a tap on the card opens — the Whisper header with 'anonymous' and the date, the body at detail size, the reaction count, and the action row with save and share; the ⋯ the final check found missing is on the card and in the detail header. Difference, stated: anonymous comments stay launch-locked behind anonymous_comments, so a Whisper's detail shows reactions and actions without a composer."),
    ('clip-menu', None, 'Fix', 'The design draws a Clip menu with no button to open it. I add one button; see Deviations.'),
    ('sound-page', None, 'Fix', 'The sound page is drawn with no way in. I add the sound row as the door; see Deviations.'),
    ('clip-comment-box', None, 'Fix', 'The comment field is drawn with no door. I add the comment button; see Deviations.'),
    ('clips-viewer', None, 'Fix', 'Bookmark is drawn opening comments by mistake. It saves; see Deviations.'),
    # Onboarding and sign-in: checked by eye against section A and B.
    ('splash', 'A-001', 'Rebuild', 'The app opens straight into a welcome screen with no brand hold. The design adds the splash and its motion.'),
    ('onb-1', 'A-001', 'Rebuild', 'One welcome screen today, no swipe intro. The design makes it three, each showing a part of campus life.'),
    ('onb-2', 'A-001', 'Rebuild', 'The second intro, on anonymity. The app explains Anonymous only after sign-up.'),
    ('onb-3', 'A-001', 'Rebuild', 'The third intro. Same screen in the app today; it becomes the last of three.'),
    ('auth-welcome', 'A-001', 'Rebuild', 'The app has welcome with Create account and Sign in. The design adds “Just looking around” as a third way in.'),
    ('guest-home', None, 'New', 'There is no read-only guest view today. Everything behind it needs a signed-out read policy.'),
    ('guest-gate', None, 'New', 'The gate that turns a guest into a member. New.'),
    ('login-lookup', None, 'New', 'A shared link opened signed out goes to sign-in today, with no record of where it was going.'),
    ('signin', 'A-007', 'Rebuild', 'Sign-in exists. The design asks for matric or staff ID in one field, with the labels and the helper text changed. The biometric door takes the phone\'s own name, not the design\'s Face ID.'),
    ('signin-typing', 'A-009', 'Extend', 'Same job; the design adds the live reassurance under the field.'),
    ('signin-error', 'A-012', 'Rebuild', 'Wrong details exist. The design says which of the two things is wrong and what to do next.'),
    ('human-check', None, 'New', 'No “are you a person” check today.'),
    ('signout-system', None, 'New', 'No screen for being signed out by the system.'),
    ('faceid', None, 'New', 'No biometrics at all. Built for the installed app only, named after the phone — Face ID, Touch ID, fingerprint or face check — and three misses hand back to the password.'),
    ('applock-offer', None, 'New', 'No app lock; the design offers it once, after the first sign-in.'),
    ('applock-why', None, 'New', 'The explanation for the lock. New.'),
    ('applock-locked', None, 'New', 'The locked state. New.'),
    ('forgot', 'A-014', 'Rebuild', 'Forgot password exists; the design makes it the ID first, then the email.'),
    ('forgot-sent', 'A-016', 'Extend', 'Reset link sent exists. The design adds what to do if nothing arrives.'),
    ('pw-new', None, 'New', 'No set-a-new-password screen today: the reset happens off-app.'),
    ('su-role', 'A-017', 'Rebuild', 'The app starts sign-up at step 1 for a student. The design asks who you are first, with four routes.'),
    ('su-lecturer', 'A-032', 'Rebuild', 'A staff variant exists. The design splits lecturer from staff or office.'),
    ('su-staff', None, 'New', 'The staff-or-office route is new.'),
    ('su-applicant', None, 'New', 'No applicant route today. Whether one is allowed is still an open decision.'),
    ('su-graduate', None, 'New', 'No graduate route today.'),
    ('su-id', 'A-020', 'Rebuild', 'Matric number exists in step 1. The design gives it a screen of its own, with the format shown before you type.'),
    ('su-id-format', None, 'New', 'The format error is new: the app only says the ID is wrong.'),
    ('su-id-exists', None, 'New', 'The “this ID already has an account” route is new.'),
    ('su-details', 'A-021', 'Rebuild', 'Step 2 exists. The design moves the details before the password.'),
    ('su-photo-sheet', None, 'New', 'No photo chooser at sign-up today.'),
    ('su-dept-list', 'A-019', 'Extend', 'The department picker exists. The design makes it a full list with search.'),
    ('su-level-list', None, 'New', 'No level picker today.'),
    ('su-handle-taken', None, 'New', 'No handle screen at sign-up today.'),
    ('su-email', None, 'New', 'Recovery email is asked for in Settings today, not at sign-up.'),
    ('su-email-code', None, 'New', 'The six-digit email code is new.'),
    ('su-code-wrong', None, 'New', 'The wrong-code state is new.'),
    ('su-code-expired', None, 'New', 'The expired-code state is new.'),
    ('su-password', 'A-024', 'Rebuild', 'The password step exists. The design adds the strength rule and the eye toggle in the same place.'),
    ('su-terms', None, 'New', 'Age and community rules are not asked at sign-up today.'),
    ('su-proof', 'A-025', 'Rebuild', 'Proof exists. The design offers three kinds (ID card, admission letter, a vouch) instead of one.'),
    ('su-proof-camera', 'A-026', 'Extend', 'Taking the photo exists; the design adds the frame and the tips.'),
    ('su-proof-review', 'A-027', 'Extend', 'Review exists. Replace and remove are new.'),
    ('su-vouch-pick', None, 'New', 'Vouching for a classmate is new.'),
    ('su-under18', None, 'New', 'The under-18 safer defaults are new.'),
    ('su-invite', None, 'New', 'No invite code today. The form of the code is an open decision.'),
    ('su-invite-bad', None, 'New', 'The invite-code error state is new.'),
    ('su-pending', 'A-028', 'Rebuild', 'In review exists. The design gives it the waiting room with a status line.'),
    ('su-rejected', 'B-004', 'Rebuild', 'Not approved exists. The design adds the reason and the two ways forward.'),
    ('su-moreinfo', None, 'New', 'Asking for more information is new.'),
    ('su-edit-waiting', 'B-010', 'Rebuild', 'Editing details while waiting exists; the design states which fields are locked.'),
    ('su-approved', None, 'New', 'No welcome-after-approval screen today.'),
    ('su-under16', None, 'New', 'The under-16 screen is new, and it is a decision, not a design: the app has no age gate.'),
    ('su-vouch-wait', None, 'New', 'Waiting for a vouch is new.'),
    ('su-vouch-declined', None, 'New', 'A declined vouch is new.'),
    ('su-staff-email', None, 'New', 'The staff email link is new.'),
    ('su-staff-email-expired', None, 'New', 'The expired staff link is new.'),
    ('legal-contents', None, 'New', 'No legal contents page today; the two documents are separate screens.'),
    ('legal-privacy', 'A-004', 'Rebuild', 'The privacy policy exists. The design re-typesets it and adds the contents page.'),
    ('legal-guidelines', 'A-002', 'Rebuild', 'Terms exist. The design splits community guidelines out as their own document.'),
    ('su-failed', None, 'New', 'The send-failed state is new.'),
    ('pw-expired', None, 'New', 'The expired reset link is new.'),
    ('pw-done', None, 'New', 'The password-changed confirmation is new.'),
    ('terms-new', 'B-014', 'Extend', 'Updated terms exist. The design adds the summary of what changed.'),
    ('recovery-later', None, 'New', '“Add later” is new.'),
    ('acct-expired', None, 'New', 'Account expired is new.'),
    ('setup-courses', None, 'New', 'There is no fill-my-feed step today: a new account lands on an empty feed.'),
    ('setup-interests', None, 'New', 'Interests are new.'),
    ('setup-follow', None, 'New', 'Suggesting five people to follow is new.'),
    ('setup-notifs', None, 'New', 'The notifications step of set-up is new; the app asks at the OS level only.'),
    ('setup-done', None, 'New', 'The feed-ready screen is new.'),
    ('perm-push', 'B-019', 'Extend', 'The app has “Stay in the loop”. The design asks after showing what is in it for you.'),
    ('perm-camera', None, 'New', 'No in-app explanation before the camera permission.'),
    ('perm-photos', None, 'New', 'No explanation before the photos permission.'),
    ('perm-location', None, 'New', 'No explanation before location.'),
    ('add-to-home', None, 'New', 'No add-to-home prompt today.'),
    ('perm-push-off', 'B-020', 'Extend', '“Notifications are off” exists; the design adds how to turn them back on, step by step.'),
    ('perm-denied-set', None, 'New', 'The refused-permissions screen is new.'),
    # The states library and class check-in, checked by eye.
    ('state-offline', 'J-012', 'Rebuild', 'No-connection screens exist per feed (J-012 to J-021). The design makes one state, used everywhere, and keeps the cache readable.'),
    ('state-error', 'J-034', 'Rebuild', '“Could not load” exists per feed. The design makes one screen with one wording.'),
    ('state-slow', None, 'New', 'No slow-network state; the app shows the loading spinner until it gives up.'),
    ('state-maintenance', None, 'New', 'No maintenance screen today.'),
    ('state-update', None, 'New', 'The app has an update banner inside the shell; the design makes it a full screen for a required update.'),
    ('state-blocked', 'B-008', 'Rebuild', 'Suspended exists as a gate. The design gives it the same shell as every other state.'),
    ('state-ratelimit', None, 'New', 'No too-many-attempts screen.'),
    ('state-camera-denied', None, 'New', 'The chat has “Microphone blocked” (D-088); the camera is not explained anywhere.'),
    ('state-404', None, 'New', 'A missing post shows an error, not a written screen.'),
    ('state-toasts', None, 'New', 'Toasts exist in code, scattered. The design lists the words, the icons and the timing in one place.'),
    ('state-empty-saved', 'J-023', 'Extend', 'The app has seven empty screens; the design makes them one library with a shared voice.'),
    ('state-skeleton-chat', 'J-032', 'Extend', 'A loading screen exists. The design turns it into skeletons in the shape of the list.'),
    ('lib-loading', None, 'New', 'A shared loading library does not exist: each screen draws its own.'),
    ('lib-errors', None, 'New', 'Errors are handled per screen; there is no shared component.'),
    ('lib-forms', None, 'New', 'Form mistakes exist per screen, with different wording.'),
    ('lib-confirms', None, 'New', 'Confirm boxes exist but are drawn three ways.'),
    ('lib-toasts', None, 'New', 'Same as the toast library above: one set of words.'),
    ('update-progress', None, 'New', 'The Android update banner exists; a progress screen with restart and failure does not.'),
    ('feature-off', None, 'New', 'A switched-off feature shows its fallback, but there is no written screen for it.'),
    ('lib-layouts', None, 'New', 'No layout page: the app is tested on a small phone but has no such screen.'),
    ('outside-emails', None, 'New', 'The app sends emails; the design shows the six of them. Work outside the app.'),
    ('outside-website', None, 'New', 'The website exists; the design shows it as part of the set.'),
    ('outside-safety-icons', None, 'New', 'Store pictures, app icon and splash. Work outside the app.'),
    ('checkin-student', A + '380' + '.png', 'Rebuild',
     "Rebuilt to design p.124: full page with the live class banner, the 24/700 heading, six 48x66 digit tiles, the gold 'Code changes in 12s' line and the dashed outcomes strip. The keyboard in the design is the phone's own, so it is not in the capture."),
    ('checkin-states', A + '381-sheet' + '.png', 'Rebuild',
     "Rebuilt to design p.124 as four separate single-state pages: a student sees only the state that is true now — no class open (the real next class, and a Timetable chip that opens the timetable), already checked in (the record's own time), the session closed (when the server says the window closed) and no network (its Try again reloads the session, never the code page). The design's four-card page is a family, not a screen: the four real captures are shown side by side below as the sheet, and nothing in the app stacks them. The card is tightened one step from p.124 so 'No class is open right now' and its Next line each hold a single line beside the pill at 390 and at 375 (15px title, 12.5px line, 40px icon, 28px pill; the design's own 16/13 and 32px pill wrap on its own page). Open: the design's offline card promises a queued code and the app has no offline queue, so that one sentence says a connection is needed."),
    ('checkin-why', A + '382' + '.png', 'New',
     "Built to design p.124: the gold distance box, the 150 m rule in words, the two rows (precise location, try again) and the 'Ask my lecturer to accept' foot. The paper-plane and refresh glyphs now match the design icon set."),
    ('attendance-mine', A + '383' + '.png', 'New',
     "Built to design p.125: one card per course at the design's 22 px radius, the percentage in the design colour (green, amber, red), the bar and 'n of m classes', with 'attend N more to reach 75%' and 'at risk'. The back is the design's bare green chevron with no glass circle behind it, and the cards sit at the design's 16 px inset. Open: the 'attend N more' line follows the class's real counts — 5 of 7 needs one more class, not the design's two."),
    ('lect-class-pick', A + '384' + '.png', 'Rebuild',
     "Built to design p.126: no group headings, one line only — 'Class' with 'CSC 301 · LT2' set right against the chevron — then Open for 15 min, the rotating code and GPS rows, and Start session at the foot with no tab bar. Choosing a class opens the picker sheet. The two-line Class form (code under the title, with the tab bar) stays on 390, where p.126 draws it."),
    ('roster-flagged', A + '385' + '.png', 'New',
     "Built to design p.128: 'CSC 301 · live' in the nav with no End, the Present / Flagged / Absent segments, rows at the design's 20 px radius with the reason under the name ('420 m away', 'Phone offline') in the design gold, Accept and Refuse chips and the 'Add a student by hand' pill; the page carries no tab bar, as p.128 does. 'Roster · 62' with End lives on 393 (p.129). Avatars are the app's initials until a student photo is on file."),
    ('attendance-export', A + '386' + '.png', 'Extend',
     "Rebuilt to design p.129: past sessions, 'One student' with the real student nearest the line (name, '3 of 8 · 38%'), the Send a warning / Send a shout-out chips, and the grey 'Download class list' foot with the spreadsheet glyph. Open: avatars are initials until a photo is on file."),
    ('checkin-success', A + '387' + '.png', 'Rebuild',
     "Built to design p.125: full page, 104 px green tick, 'You're checked in!', the class line, the streak and +10 points chips, and the full-width Done at the foot."),
    ('checkin-wrong', A + '388' + '.png', 'Extend',
     "Rebuilt to design p.125: full page, back chevron, centred 'Class check-in', 24/700 heading, six red ringed digit tiles and the red line with the info icon. No banner, no single field, no green button."),
    ('checkin-gps', A + '389' + '.png', 'New',
     "Built to design p.125: orange pin-off hero, 'You seem far from LT2', the flagged-not-blocked sentence, Okay and 'I'm in class. Why is this?'."),
    ('checkin-lecturer-start', A + '390' + '.png', 'Rebuild',
     "Rebuilt to design p.126: Class and Open for rows, the rotating code switch, the GPS check switch, and the Start session foot above the app's own tab bar. Content rows line up with the design within 2 px at 2x."),
    ('checkin-lecturer-code', A + '391' + '.png', 'Rebuild',
     "Rebuilt to design p.126: the 300 px ring, the 58 px code, 'New code in Ns', and the '62 of 128 students checked in' pill that opens the roster. Ring and code match the design box for box; the count pill is within 1 px."),
    ('checkin-end-confirm', A + '392' + '.png', 'Extend',
     "Built to design p.127: a 290 px alert over the roster, 'End this session?', the checked-in sentence, Keep open in green and End now in red, on a black 40% scrim that covers the whole screen — the tab bar and its centre button are not drawn behind the alert. Open: the sentence wraps in two lines here, three in the design's type."),
    ('checkin-roster', A + '393' + '.png', 'Rebuild',
     "Rebuilt to design p.127: 'Roster · 62' with End, the Present / Flagged / Absent segments, avatar rows with the check-in time, and the late mark."),
    ('checkin-projector', A + '394' + '.png', 'New',
     "Built to design p.129: black page, letterspaced 'CSC 301 · CHECK IN', the 84 px green code, a 160 px white QR tile and 'gsuconnect.com/in · New code in Ns'. The QR is a real, scannable code; the design draws a placeholder glyph."),
    ('checkin-summary', A + '395' + '.png', 'Keep',
     "Built to design p.129: 'Attendance report' with the share button, the session count and 86 % average card with one bar per class, and only the students under 75 % with LOW and WATCH pills. Open: avatars are initials until a photo is on file."),
]

L = '/comparison/design-vs-app/launch/app/'

CURATED += [
    ('splash', L + '1-splash-sheet.png', 'Rebuild',
     "Built to design p.4: the brand wash from #17c98a to #02402c, the 112 px white tile at 30 px radius, 'GSU Connect' at 36/700 and 'Your campus. Your people.' at 17. The tile holds our own cap mark, not the design's rings. The mark rises 0.9 → 1 in 280 ms and the screen is gone in 700 ms. No switch."),
    ('onb-1', L + '2-welcome-people-sheet.png', 'Rebuild',
     "Built to design p.4: the design's own three photographs, lifted out of its asset folder (p11 on the steps, p8 at the Meru arch, p7 on the grass), in the design's boxes — 180×250, 160×210, 200×190 at 28 px radius and -6°, +5°, -2°, the bottom card at left-80 / bottom-24, the right one dropped 30 px — with 'Amina reacted' and '14-day streak' at the design's pill positions. Skip at 62, the 7 px dots, 32/700 headline, 52 px Continue. Swipe, dots and Skip move the same carousel. No switch. In dark the page is black, the photographs and their pills are untouched, the dots keep the green and Continue prints a black label on #2BD68C, as the design's dark frame draws it."),
    ('onb-2', L + '3-welcome-anonymous-sheet.png', 'Rebuild',
     "Built to design p.4: the cards at the design's insets (20 px margin, 12 px on each card, the second 24 px further in), the 28 px radius, the #14112f → #271e6b → #4b2fb8 gradient with the 1 px dot grid, the 190 px mask watermark at 7 % behind the reactions, the 44 px quote mark in white/15, the '...' menu dots beside the department line, and the design's counts and glyphs — 214 / 98 / 41 / 36 and 402 / 98 / 41 / 36 with the round comment mark — then 'Identity sealed · nobody can browse it' in the design's indigo. On a 320×640 screen the whole block, pill included, scales as one piece so the pill sits clear of the dots. Deviation, stated: at 390×844 the design's own cards run past its 480 px block into its headline, and its dark frame runs them over 'Say it. Without your / name.' in full; the app draws the block 20 px shorter so the headline stays its own. In dark the page is black and the cards keep their indigo; nothing else changes."),
    ('onb-3', L + '4-welcome-campus-sheet.png', 'Rebuild',
     "Built to design p.4: the brand-glow 'Next class · 40 min' card, the Registry row inside the design's gold ring (#ffd45c → #f5a300 → #ff8a00, surface gap, dark landmark tile) with the design's gold seal — a filled scalloped badge with a surface tick, not the app's medal glyph — then the check-in row on the design's bright green (#34c759 light, #30d158 dark) with the white tick and the +10 pts pill in the design's accent tone. 'Attendance streak · 9 classes' holds one line at 375, as the design draws it. The Registry glyph is drawn to the design's columns. No switch. In dark the page is black, the glow card and the gold ring are unchanged, and the design's own dark frame overlaps 'School life, sorted.' with its cards where the app's block ends above the headline."),
    ('auth-welcome', L + '5-get-started-sheet.png', 'Rebuild',
     "Built to design p.5: the brand-soft band from the status bar to 474, our cap mark in the 104 px green squircle, 'GSU Connect' at 34/700, then Create account, I already have an account and 'Just looking around' over the legal line. All three doors work: sign-up, sign-in, and the guest view. No switch. In dark the band turns the page's black, the squircle keeps the green, Create account prints a black label and the second button takes #1C1C1E."),
    ('guest-home', L + '6-guest-home-sheet.png', 'Rebuild',
     "The entry is built (Chapter 01's 'Just looking around' has to lead somewhere): the guest banner with Join and the read-only feed. The full guest shell — header, tabs, the real public feed — is Chapter 02, and this sheet is redrawn from the same capture Chapter 02 uses, so the two chapters cannot drift apart again: the earlier frame here showed two sample posts that the harness made up because migration 20261338 had not been applied. It is applied now, and with no approved public post on file the read is honestly empty. In dark the page is black, the banner keeps its #072217 tint and the dock is one flat plate."),
    ('guest-gate', L + '7-guest-gate-sheet.png', 'Rebuild',
     "The sheet is built: 60 px tile, 'Join to like this', the explanation, Create account, Sign in, Not now, over the dimmed guest feed — captured from the same run as Chapter 02's sheet 7, not from a harness post: the earlier frame behind this scrim held two made-up sample posts. Chapter 02 completes screens 6–8. In dark the sheet is the #1C1C1E card on the page's scrim and Not now keeps the green."),
]

A2 = '/comparison/design-vs-app/auth/app/'

# Chapter 02 replaces the chapter-01 placeholders for 6 and 7 and adds 8.
CURATED += [
    ('guest-home', A2 + '6-guest-home-sheet.png', 'Rebuild',
     "Rebuilt to design p.6: the brand-soft banner with the eye and Join, 24 px cards on a hairline ring, a 40 px avatar, 15/600 name, 12 px 'dept · time', 16 px body and the three 21 px glyphs at the design's 24 px gaps, over the app's own glass dock. It reads the real public feed — approved, named posts only, never a whisper or class content (migration 20261338, applied) — and with nothing approved on file this pass's capture is the honest empty card, not a harness post. States: skeleton while reading, the honest empty card, and a failed read with Try again. Open: initials, not faces — confessions stores no author photo. In dark the banner keeps its #072217 tint, the card is #1C1C1E on the black page, and the dock is one flat plate with no sheen."),
    ('guest-gate', A2 + '7-guest-gate-sheet.png', 'Rebuild',
     "Rebuilt to design p.7: the 380 px sheet with the 60 px tint tile at 20 px radius, 'Join to like this', the 15 px explanation, Create account, Sign in and Not now. It names what was tapped — like, comment, chat or post — and all three doors work: sign-up, sign-in, and back to the feed. In dark the sheet is the #1C1C1E card inset from the page's scrim, the tile keeps its tint and Not now keeps the green."),
    ('login-lookup', A2 + '8-login-lookup-sheet.png', 'New',
     "Built to design p.8: our cap mark in a 36 px gradient tile, 'GSU Connect', then the card that answers a shared link — 21 px title, 15.5 px body, Sign in to see more and Create account. A ?post= link opened signed out lands here, and after signing in the app opens that post. This pass's capture is the not-public card, and that is the truthful frame: the earlier one showed a made-up post by 'Amina Bello' that no database row matches. With the feed applied but nothing approved on file, any shared link resolves to 'This post isn't public' for a guest. Open: the design's reaction counts and its members' note count cannot be drawn — a guest cannot read reactions, so 84 and 1.2k would be invented. In dark the card is the #1C1C1E surface on the black page and Sign in to see more prints a black label on the green."),
    ('signin', A2 + '9-signin-sheet.png', 'Rebuild',
     "Rebuilt to design p.9: 32/700 'Welcome back', the design's subtitle, 13 px labels over 54 px wells at 16 px radius, our own ID-card and lock marks, the eye, a 15 px Forgot password?, then Sign in and 'New here? Create account'. Email still signs in. The Face ID button is drawn for the installed app only: a browser tab cannot ask the phone. In dark the wells are #1D1D1F on the black page, Sign in prints a black label on #2BD68C and Forgot password? keeps the green, as the design's dark frame draws them."),
    ('signin-typing', A2 + '10-signin-typing-sheet.png', 'Extend',
     "Built to design p.9's keyboard state: the focused well turns to the card colour with a 2 px accent ring, a 13 px reassurance line sits under the ID while it does not yet look like one, Return moves to the password, and the form shrinks by the keyboard's own height so the foot and Sign in stay above it. Captured focused at 375 and 320 with the caret in the password well; a desktop browser draws no OS keyboard, so the panel shows the sheet without the keys. In dark the focused well is #1D1D1F inside the green ring and the dots of the typed password keep the ink's grey."),
    ('signin-error', A2 + '11-signin-error-sheet.png', 'Rebuild',
     "Rebuilt to design p.9: the typed ID is kept, the password well turns red under 'That password doesn’t match. 4 tries left.', then Try again and Reset password by email. The app now knows which half failed, so an unknown ID says 'We couldn’t find an account with that ID.' No server string reaches the screen. Shake, light haptic, and the countdown lock at the server's limit. Difference, stated: the design draws its third attempt and prints 2 tries left; this capture is the first, and the app counts down from 5 — the words and the red well are the page's, the number is the app's real one. The lookup and the token call are stubbed for the capture (a registered matric, then the server's own 'Invalid login credentials'), so the panel shows the line the app writes for a wrong password and nothing the server wrote. In dark the well is #1A0706 inside the red ring and the label under it keeps the page's red."),
    ('human-check', A2 + '12-human-check-sheet.png', 'New',
     "Built to design p.24: 'Quick check', the gradient card with the piece and the gap, the slide knob and 'I’m having trouble' at the foot. Behind `security_captcha_enabled`, which is OFF at launch — seed row, migration 20261339, written and not applied. Captured by answering the switch on, which is the same read an admin flip makes. Nothing scores the answer yet, which is why it stays off. In dark the page is black, the gradient card keeps its green face, Slide to verify is the #1D1D1F pill and the foot line keeps the green."),
    ('signout-system', A2 + '13-signout-system-sheet.png', 'New',
     "Built to design p.24: the 270 px alert, 'Please sign in again', the one-line reason and a bold Sign in. Shown when a session ends on its own — revoked, expired, password changed elsewhere — and never when the person pressed Sign out; the ID is pre-filled from this phone and drafts stay. Captured through the `?screen=signout` door, which sets the same state the event sets. In dark the alert is #1C1C1E over the page's scrim, the sign-in screen behind it dims to #0F0F11 and Sign in keeps the green."),
    ('faceid', A2 + '14-faceid-sheet.png', 'New',
     "Built to design p.9: the 270 px card at 30 px radius, our own face mark at 64, 'Face ID', 'Sign in to GSU Connect', Enter Password. Drawn only inside the installed app and only when the phone offers a biometric check; `?faceid=1` puts the door on the sign-in screen for the capture, and the panel is that button pressed — the card is the same component the phone opens. A refusal closes the card and puts the caret in the password field. The sensor call itself lands with App Lock (screens 15–17); a browser has no sensor, so the card stays open in the capture. In dark the card is #1C1C1E over the page's scrim, Enter Password keeps the green and the dimmed Sign in sits at #17754D."),
]

S5 = '/comparison/design-vs-app/signup/app/'

CURATED += [
    ('applock-offer', S5 + '15-applock-offer-sheet.png', 'New',
     "Rebuilt to design p.15 and measured against the new capture: the card is 338 device px tall — the design's 338 — on #EFEFF0 rather than the old #F2F2F7, with the item text at 17.5 px on a 23.5 px line in a 277 px column, which is what makes the first item break where the design breaks ('Asks only after you leave the app for a / while', then 'changes and / account deletion'). The lock carries its keyhole dot, the key is the design's round bow with two teeth, the shield keeps its tick, and every Face ID mark in the chapter draws dot eyes. At 320 the tile, title and card tighten so the whole card stands clear of the buttons instead of being cut at the fold. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. The dark panel is captured here for the first time: the card, its two rows and the sheet sit on the page's #1D1D1F, the button prints a black label on #2BD68C, and the hero tile now carries the page's neutral shadow instead of the green halo the earlier capture showed."),
    ('applock-why', S5 + '16-applock-why-sheet.png', 'New',
     "Rebuilt to design p.16: the title is set at 34 px, so its ink measures 397 by 60 device px against the design's 398 by 60 — it was 374 by 56 at 32 px. The three numbered cards keep the design's line breaks, the Face ID tile in card 2 and the mark in the button use dot eyes, and the clock in card 3 points at two o'clock rather than three. Card 1 is 93 px against the design's 93, cards 2 and 3 112 against 112, and the info box below them 83 against 83. At 320 the type and card padding tighten so card 3 and the info box both sit above the pinned foot. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the three cards sit on #1D1D1F with their hairline rings, the numbered titles stay white and the info line keeps its grey; the foot button's label is black on the page's green."),
    ('applock-locked', S5 + '17-applock-locked-sheet.png', 'New',
     "Rebuilt to design p.17 to the design's own tile: 196 device px tall from y 568 to 763 (was 192 px from y 550), a 2 device px rim at #4EAF8E over an interior gradient from #30A27B to #2E9271, and an 80 px lock (was 74). With the tile on the design's baseline the gap above the title is the design's 57 px instead of 78, and the 67 px face mark starts at the design's y 1031. The title ink is 533 device px against the design's 534, and the two foot actions sit where the design puts them. At 320 the tile, type and foot tighten so 'Use passcode' is on the screen and the face mark is clear of the buttons. The dark panel shows the same tile in both themes, as the page draws it; the two foot actions print black labels on the green fill."),
    ('forgot', S5 + '18-forgot-sheet.png', 'New',
     "Rebuilt to design p.18: 'Reset your password' at 35 px with the 18 px two-line subtitle, the 14 px 'Matric / Staff ID' label, one 54 px field carrying GSU/21/CSC/1042 under the 2 px green ring with the ID-card mark, and the green Send reset link in the foot. 'Forgot your password?' and the recovery helper are gone. Field 254–312 against the design's 255–313. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the well takes #1D1D1F under the green ring and Send reset link prints a black label."),
    ('forgot-sent', S5 + '19-forgot-sent-sheet.png', 'New',
     "Rebuilt to design p.19 and re-read against this pass's capture: the masked address is the page's six bullets in the body's own grey — 'i••••••@gmail.com' — where the app printed five in near-black, so the first subtitle line now measures 303.5 px against the design's 319 at the same 18 px. 'Back to sign in' drops to 18 px and its ink lands on the design's 112.5 exactly; 'Resend available in 0:24' drops to 14.5 px and lands on 145.5 against 145. The 104 px mail tile, the 209 px title and the 52 px Open Mail button are unchanged, and at 320 the subtitle takes the design's three lines with the whole foot — Open Mail, Back to sign in, the resend line — above the fold. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the mail tile keeps its green face and now carries the page's neutral shadow, and Open Mail prints a black label."),
    ('pw-new', S5 + '20-pw-new-sheet.png', 'New',
     "Rebuilt to design p.20: the red strength fill is 104.5 px against the design's 104 (166 device px before), the rule circles are 15 px against the design's 14 (42 before), and the label, the helper and the open rules sit on the design's greys at 400 weight instead of near-black at 600. The 375 layout is untouched — Save password still follows the confirm field — and at 320 the title, labels and both wells tighten so the confirm field and its 'Passwords don't match yet' line both sit above the pinned Save button instead of under it. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the two wells are #1D1D1F, the confirm well's tint is the page's #1A0706, the rule circles keep their green outlines and green ticks exactly as the page draws them (they are not filled circles), and Save password prints a black label."),
    ('su-role', S5 + '21-su-role-sheet.png', 'New',
     "Rebuilt to design p.21: the unselected cards are #EFEFF0 rather than the bluish #F2F2F7, Staff or office is the windowed office block with a door in place of the columned temple, and Applicant is the design's sparkle — big four-point star, small plus, dot. The subtitles sit at 15 px in the design's 215 px column, with the Student line held to 196 px so it breaks at the design's 'reviewed in / under 24h', and a soft break after 'read-' so Applicant breaks at the design's hyphen. At 320 the title, icons and card padding tighten so all four cards, Applicant included, sit above Continue. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the selected card's fill is the page's #072217 with its 2 px green ring, and the check inside the green circle is black."),
    ('su-lecturer', S5 + '22-su-lecturer-sheet.png', 'New',
     "Rebuilt to design p.22 and re-read against this pass's capture: the three wells now take the page's neutral #EFEFF0 (they were drawing the bluish #F2F2F7), each 54 px tall at y 241 / 338 / 435 against the design's 244 / 339 / 435, under 14 px labels and with the design's own field copy. The title keeps the page's break ('Tell us about your / teaching'), the four-step bar shows the design's two green segments at 4 px on 6 px gaps, and the helper line sits 4 px below the design's baseline. The Continue foot is at the design's y 768–818 and its 50 px height. At 320 the helper takes two lines and the last well still clears the pinned foot by 30 px. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the three wells are #1D1D1F and Send confirmation link prints a black label."),
    ('su-staff', S5 + '23-su-staff-sheet.png', 'New',
     "Rebuilt to design p.23 and re-read against this pass's capture: the three wells take the page's #EFEFF0 (the app was drawing the bluish #F2F2F7 there) at the design's 54 px and its y 244 / 339 / 435 to within a pixel, so Office, Staff ID and Work email line up with the page. The title keeps its break after 'you' ('Which office are you / with?'), the four-step bar carries two green segments, and Send confirmation link sits in the foot at the design's y 768–818. At 320 the title takes the narrower two-line break and the last well clears the pinned foot by 93 px. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the wells are #1D1D1F and the foot button's label is black on the green."),
    ('su-applicant', S5 + '24-su-applicant-sheet.png', 'New',
     "Rebuilt to design p.24 and re-read against this pass's capture: the two wells take the page's #EFEFF0 at 54 px, at y 297 and 394 against the design's 296 and 391, with 'Optional, helps us confirm you' under the second and the lavender notice below it at the design's #EAEAFA. The title keeps the page's break ('Welcome, future / Gombe student') and the subtitle its two lines, and the bar's two green segments sit directly under the copy. At 320 the notice ends at y 538 — 26 px clear of the pinned Continue at 564 — and the title takes the narrower break. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the wells are #1D1D1F, the lavender notice keeps its own tint and Continue prints a black label."),

    ('su-graduate', S5 + '25-su-graduate-sheet.png', 'New',
     "Built to design p.25: 'Graduate' in the centred header over the back chevron, 'You made it. Stay connected.' breaking after 'Stay', one green segment of the four-step bar under it, the three filled wells at 54 px on 16 px radius (GSU/17/ECO/0388 with the ID-card mark, 2021 with the cap, Economics with the book), then the indigo 'GRADUATE BADGE ON YOUR PROFILE' pill — 238 by 20 px at 12 px/700 against the page's 229 by 19.5 — and Continue in the pinned foot at the design's y 768. This is a new route: the app's sign-up has no graduate door, and the matric well is printed rather than typed because the design shows it already known. Difference, stated: the wells begin about 10 px lower than the page's, because the app sets the 35 px title on a 42 px line where the page's two lines are shorter; the wells' own 54 px pitch, the badge's 20 px and the foot are the page's. At 320 the title keeps the same two lines and all three wells plus the badge clear the pinned foot. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the three wells are #1D1D1F, the badge keeps its indigo face and Continue prints a black label on the page's green."),
    ('su-id', S5 + '26-su-id-sheet.png', 'New',
     "Built to design p.26: the '2 of 6' count at the right over a six-segment bar with two green, no centred header because the page has none, the 35 px 'Your matric number', 'Exactly as on your student ID card.', one 54 px well holding GSU/21/CSC/1042 under the 2 px green ring with the ID-card mark and the green tick, then the pale-green guess chip reading 'Looks like Computer Science · 2021 intake' on one line, and Continue in the flow 24 px under it. Difference, stated: the chip is 15 px in an 11 px inset where the page sets 15.5 in 14 — at the page's own measure the string ran past the column and broke to two lines, and one line is what the page shows. Difference, stated: Continue sits 27 px lower than the page's, the chip and the subtitle's line box taking a few px more. At 320 the title takes two lines and the chip two; the page has no 320 frame. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the well is #1D1D1F, the guess chip is the page's #072217 and the tick inside its green circle is black."),
    ('su-id-format', S5 + '27-su-id-format-sheet.png', 'New',
     "Built to design p.27: the centred 'Your matric number' header, 'What’s your matric number?' on two lines with the page's apostrophe, 'It’s printed on your student ID card.', the red ring well holding GSU/21/CSC/104 with the ID-card mark, the 15.5 px error line 'Check the format: GSU/21/CSC/1042 (school / year / dept / number)' breaking exactly where the page breaks it — after '(school /' — then 'I don’t have a matric number' over 'Where do I find it?'. Both lines are real doors: the first returns to the role question, the second opens the format note. Difference, stated: the form sits about 25 px lower than the page's, the app's two-line 35 px title taking more height than the page's. At 320 the title, the error and both links sit above the fold. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the error well is the page's #1A0706 under the red ring, and the error line keeps the page's red."),
    ('su-id-exists', S5 + '28-su-id-exists-sheet.png', 'New',
     "Built to design p.28: the centred header, 'You may already have an account' on two lines at 375, 'GSU/21/CSC/1042 is already registered.' on one line in the body's grey, the matric well printed read-only, then the page's pair — 'Sign in instead' on the pale-green tint at 52 px and 'Reset my password' on the fill, 18 px apart — and 'This isn't me' 20 px under them in the brand green at 17/600. Difference, stated: none found against this pass's capture; the page's five blocks are in the page's order at both widths, and where the page has no 320 frame the title simply takes two lines earlier. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark 'Sign in instead' sits on the page's #072217 tint, 'Reset my password' on #1D1D1F, and 'This isn't me' keeps its green."),
    ('su-details', S5 + '29-su-details-sheet.png', 'New',
     "Built to design p.29: the '3 of 6' count over a six-segment bar with three green, the 95 px photo circle with its camera mark and the 40 px green add button over the corner, then four wells at 54 px — Full name 'Ibrahim Musa', Display handle 'ibro_m', the 15 px 'gsuconnect.com/ibro_m' line, Department 'Computer Science' and Level '200 Level' with the up/down marks — and Continue in the foot at y 768. Both pickers are real doors: Department opens 31, Level opens 32, and the choice comes back to this screen. Difference, stated: none by measurement at 375 — the avatar starts on the page's line and the wells on the page's. At 320, where the page has no frame, the avatar shrinks to 62 px, the wells to 46 and the labels to 13.5 so all four wells sit above the pinned foot. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the wells are #1D1D1F, the avatar circle is the same neutral, and the add button's plus is black on the green as the page draws it."),
    ('su-photo-sheet', S5 + '30-su-photo-sheet-sheet.png', 'New',
     "Built to design p.30: the four-row sheet over the dimmed details skeleton — Take photo (green), Choose from library (blue), Use my initials (indigo, 'Green circle with IM' on a second line) each with its chevron, then Remove photo (red) with none, as the page draws it. Rows are 52 px on the page's hairlines, the tiles 44 px, the inset 20, the grabber 8 px in, and the sheet is the only white under the scrim. Difference, stated: the sheet is about 34 px shorter than the page's and so starts that much lower — the page's title band is 61 px against the app's 54 — while the rows themselves match. At 320 the sheet takes the full width and its rows stay 52 px. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the sheet is the page's #1C1C1E card, inset 20 px from both sides and the bottom with all four corners rounded, over the 40 % black scrim that keeps the six-row details skeleton legible behind it, as the page draws it. Correction from this pass: the dark scrim was an opaque #111112 and hid those rows, which the old capture predated; it is 40 % black again, and the dark frames of 30 and 32 were re-shot on the black page."),
    ('su-dept-list', S5 + '31-su-dept-list-sheet.png', 'New',
     "Built to design p.31: Cancel at the left of the top strip in the brand green (the page's word, not a chevron), 'Department' centred, the search strip with the page's magnifier, then faculty groups under 13.5 px upper-case heads with 52 px rows on hairlines, the green tick on the selected department, and the orange '+' tile 'My department isn't listed · Tell us' with its chevron pinned under the list. Difference, stated: the strip counts 64 — the app's live department register — where the page prints 38, and nothing is rounded to the page's number. Difference, stated: the page's own list is short enough that its three faculty heads, its ticked Computer Science and Law all fit one screen; the app's is the real 64 in alphabetical order, so the first screenful is the Faculty of Agriculture's group and the ticked Computer Science is further down. The heads read the app's own faculty names — 'Faculty of Agriculture', 'Faculty of Management Sciences' — where the page says Science, Social Sciences and Law. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark each faculty's rows are one rounded #1C1C1E card on the black page, the search strip and the 'isn't listed' tile take #1D1D1F, and the light panel stays the page's flat rows."),
    ('su-level-list', S5 + '32-su-level-list-sheet.png', 'New',
     "Built to design p.32: the sheet over the dimmed details skeleton with its grabber, 'Your level' centred, and the page's nine rows — 100 to 600 level (600 carrying '(Medicine, Pharmacy)'), Postgraduate, Graduate · finished at GSU and Staff — at 52 px on the page's hairlines, with the page's white below Staff and the green tick on the selected level. Difference, stated: the page writes '200 level' here and '200 Level' on screen 29, so the tick compares without case and the screen returns the list's own spelling. Difference, stated: the sheet's top sits within 10 px of the page's at 375, and at 320 all nine rows still fit above the home bar. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the sheet is the same inset #1C1C1E card, 20 px clear of the sides and the bottom, with the tick inside no circle and the level rows on the page's hairlines."),
    ('su-handle-taken', S5 + '33-su-handle-taken-sheet.png', 'New',
     "Built to design p.33: the centred 'Your details' header — the page names the step, not the field — 'Pick your @handle' at 35 px, 'This is how people find you.', the 14 px 'Handle' label, the red ring well with its @ mark and the taken value, the 15.5 px '⚠ @ibro_m is taken', then 'Or try this' over a filled well carrying the sparkle and 'ibro.m_csc', the 15 px rule line and the three chips, the selected one black on #0B0F0D. Difference, stated: the chips are 16 px in a 13 px inset and 25 px tall so all three hold the page's one line at 375; at 320, where the page has no frame, they take two lines. Difference, stated: the form sits about 15 px lower than the page's for the same leading reason as screen 27. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the selected chip flips to white with black text as the page draws it, the error well is #1A0706 and the guess well is #1D1D1F."),
    ('su-email', S5 + '34-su-email-sheet.png', 'New',
     "Built to design p.34: the '4 of 6' count over the six-segment bar with four green, 'Add a recovery email' on two lines, the page's two-line subtitle, the 58 px well holding ibrahim.musa@gmail.com under the green ring and the envelope mark, then the info card with the filled green shield the page draws — not an outline — and 'Your matric number stays hidden from other students. Only your name and department show.' at 16 px in the body's grey, and Continue in the flow. Difference, stated: the card's copy takes two lines at 375 as the page's does and three at 320, where the page has no frame. Difference, stated: Continue sits about 26 px lower than the page's. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the well is #1D1D1F and the info card takes the page's green outline shield with a green tick in both themes; its copy takes the page's three lines at 375 and four at 320."),
]


# Chapter 02 continues: 35-56, rebuilt from this pass's captures.
CURATED += [
    ('su-email-code', S5 + '35-su-email-code-sheet.png', 'New',
     "The six-digit email code, built to design p.35: the five-segment step bar at 5 of 6, 'Enter the 6-digit code', the masked address under it, six boxes with 4 8 2 filled and the green ring on the next empty one, and Verify in the foot. At 320 the title takes two lines and the boxes stay 40 px; in dark the empty boxes are #1C1C1E under the green ring and Verify prints a black label."),
    ('su-code-wrong', S5 + '36-su-code-wrong-sheet.png', 'New',
     "The wrong-code state, built to design p.36: the same header, the four entered boxes ringed red, the red 'That code is wrong, 2 tries left.' line under them, 'Didn't get it? Send a new code' beneath that, and the keypad up. Difference, stated: the app draws its own keypad where the page shows the system one, so the keys are the app's 40 px tiles at both widths."),
    ('su-code-expired', S5 + '37-su-code-expired-sheet.png', 'New',
     "The expired code, built to design p.37: 'That code has expired' with the ten-minute line, the five boxes dimmed to the page's grey, 'Send a new code' in the foot with the sparkle mark, and 'Use a different email' under it. Difference, stated: the app keeps the submitted 4 8 2 1 0 readable in the dimmed boxes where the page leaves them blank — the numbers are what the student typed, and hiding them reads as data loss."),
    ('su-password', S5 + '38-su-password-sheet.png', 'Rebuild',
     "The password step, built to design p.38: the six-segment bar at 5 of 6, 'Create a password', the 54 px well with its dots and the eye toggle, and the strength rule — the green rule row with 'Strong' at its right, then the three ticked rules. Verified passwords open Continue in the foot; a short one leaves it dimmed, as the page draws the pair."),
    ('su-terms', S5 + '39-su-terms-sheet.png', 'New',
     "One last thing, built to design p.39: the three-part date wheels with 15 · April · 2003 selected, the three ticked community rules with their marks, the terms line and Create account. At 320 the wheels and rules tighten so the whole list and the foot stay on one screen. In dark the wheel wells take #1D1D1F and Create account prints a black label."),
    ('su-proof', S5 + '40-su-proof-sheet.png', 'Rebuild',
     "The proof chooser, built to design p.40: the three routes in one grouped list — hairlines between rows in the light, a single #1C1C1E card in the dark — at 38 px tiles, with 'Continue without proof' under the foot. Difference, stated: the three marks read 1–2 px larger than the page's, and the row titles sit within half a point of the page's size; the rhythm of the rows is the page's 52/56."),
    ('su-proof-camera', S5 + '41-su-proof-camera-sheet.png', 'Extend',
     "The ID viewfinder, built to design p.41: the dashed frame on the near-black field, the three tip pills, the shutter with its ring, and the library and torch marks. The page draws this screen the same in dark, so the app does too — the 375 and 320 dark captures are pixel-identical to the light ones and differ only by the capture tag that records the theme they were shot under. The driver now fails a row whose dark file equals its light file, so this can never again be a silent copy."),
    ('su-proof-review', S5 + '42-su-proof-review-sheet.png', 'Extend',
     "The photo check, built to design p.42: the ID card in its rounded frame — the app draws the card, the page photographs one — the purple 'Only the GSU Connect approvals team can see it' notice, and Use this photo, Retake and Remove in the foot. Difference, stated: the card's inner type is within a point of the page's and its subtitle and blurb run a half point under; the card drawing itself is the app's, not the page's photograph."),
    ('su-vouch-pick', S5 + '43-su-vouch-pick-sheet.png', 'New',
     "Who can vouch for you, built to design p.43: the search strip, the 'Computer science · verified' head, the six verified classmates at 52 px rows with @handle · level under each name and the Ask pill on the green at every row's right, then 'Share a vouch link instead' in the foot."),
    ('su-under18', S5 + '44-su-under18-sheet.png', 'New',
     "The under-18 safer defaults, built to design p.44: the blue shield tile at the page's size, 'Safer by default' with its two-line subtitle, then the four protections — Private account, Anonymous posting is off, Messages from your connections, Location sharing off — on the page's hairlines in the light and one #1C1C1E card in the dark. At 320 the tile, the title and the rows tighten so the last protection clears the pinned Continue by more than a hundred pixels instead of ending under it."),
    ('su-invite', S5 + '45-su-invite-sheet.png', 'New',
     "The invite code, built to design p.45 and shot with the keyboard up: six boxes with G S U 7 K filled and the green ring on the last, the black-on-green VALID badge at the field's right, the Amina Bello · Class rep row, Apply code, and the keyboard with return live. A browser cannot raise the system keyboard, so the frame is the app's own keyboard behind a capture-only ?kb=1 door; nothing else in the flow shows it."),
    ('su-invite-bad', S5 + '46-su-invite-bad-sheet.png', 'New',
     "The invite code with every refusal printed, built to design p.46: the red-ringed well holding CSC200-BH3K2PA, the red line under it, then the four routes — Wrong, Expired, and Stopped — each with what the app would say and its own action, Apply code in the foot and 'Skip for now' beneath. At 320 the four cards still clear the foot."),
    ('su-pending', S5 + '47-su-pending-sheet.png', 'Rebuild',
     "In review, built to design p.47: the hourglass in its green ring, 'We're reviewing you', the two-line promise, then the three facts — Position in queue #12, Estimated time ~3 hours, Submitted Today, 9:20 AM — on the page's hairlines, with 'Notify me when approved' in the foot and 'Browse while I wait' under it. The queue number and the estimate are printed as the page prints them; the app has no queue service to read a real one from yet."),
    ('su-rejected', S5 + '48-su-rejected-sheet.png', 'Rebuild',
     "Not approved, built to design p.48: the red cross tile, 'We couldn't approve this yet', the reason line, the reviewer's note — now in a filled card, #1C1C1E in the dark with the page's icon, label, quote and byline — then Correct and send again, Appeal this decision and Contact support. Difference, stated: the tile measures 98 px against the page's 104."),
    ('su-moreinfo', S5 + '49-su-moreinfo-sheet.png', 'New',
     "The reviewer's question, built to design p.49: the green from-the-approvals-team panel with the question and the room, the prefilled answer well with its caret, 'Add a photo (optional)' under it, and Send answer in the foot."),
    ('su-edit-waiting', S5 + '50-su-edit-waiting-sheet.png', 'Rebuild',
     "Editing while waiting, built to design p.50: the timeline — Sent, In review with the amber NOW chip, Decision — in a filled card in the dark and on the page's open lines in the light, then the three 54 px fields with their 18 px labels, and the two action rows at 52 px with 32 px tiles. Save sits in the header as the page puts it."),
    ('su-approved', S5 + '51-su-approved-sheet.png', 'New',
     "Approved, built to design p.51: 48 pieces of confetti over the brand field, the 106 px portrait in its gold ring, 'You're in, Ibrahim.' at 31 px on 320 and 35 px on 375, the 17/22 welcome line, the First Year Explorer chip and Let's go in white. The page draws the celebration the same in both themes — its dark plate differs only on the device shadow outside the screen — so the app's dark frames are pixel-identical to the light ones by design, and the files differ by the capture tag that records the theme. The driver exits non-zero if a dark file equals its light file, which is what caught this pair."),
    ('su-under16', S5 + '52-su-under16-sheet.png', 'New',
     "Under 16, built to design p.52: the orange calendar-with-cross tile, 'You're a little early', the two-line copy, the note that the date is not kept, Okay in the foot and Why 16? beneath. In dark the note takes the page's #1C1C1E card."),
    ('su-vouch-wait', S5 + '53-su-vouch-wait-sheet.png', 'New',
     "A vouch that is still waiting, built to design p.53: the blue person-check tile, 'Asked Hauwa to vouch', the promise line, then the Hauwa Yusuf row with her portrait, 'Asked just now · no answer yet' and the amber WAITING badge, Continue in the foot and 'Ask someone else' under it."),
    ('su-vouch-declined', S5 + '54-su-vouch-declined-sheet.png', 'New',
     "A vouch that came back no, built to design p.54: the orange person-cross tile, 'Hauwa couldn't vouch', the line that a no is not held against you, 'Ask someone else' in the foot and 'Upload my ID instead' under it."),
    ('su-staff-email', S5 + '55-su-staff-email-sheet.png', 'New',
     "The staff work email, built to design p.55: the blue mail tile, 'Check your work email', the line naming bursary@gsu.edu.ng, Open Mail in the foot and 'Use a different email' under it. At 320 the title takes two lines and the address keeps its line."),
    ('su-staff-email-expired', S5 + '56-su-staff-email-expired-sheet.png', 'New',
     "The expired staff link, built to design p.56: the orange mail tile with its cross, 'That link has expired', the 24-hour line, 'Send a new link' in the foot and Contact support under it."),
]

S3 = '/comparison/design-vs-app/setup/app/'

# Chapter 03 replaces the chapter-01 guesses for 57–68 with the real build.
CURATED += [
    ('setup-courses', S3 + '57-setup-courses-sheet.png', 'New',
     "Built to design p.57: the four-step bar with no back chevron (the design draws none), the plain course list — no card wrapper, hairlines only, as the design lays it out — the read-only 'Computer Science · 200L' row with Lock and Wrong? (opens the real profile editor), six pre-ticked CSC/MTH/STA/GST/PHY rows from our own register and an Add-a-course-code row, then the four Hostel chips and a pinned Continue. Codes are saved through updateOwnStudyProfile into profiles.study_courses — the Study Library's own field, max 8, upper-cased. Open: we hold a register for Computer Science only; another department starts empty and says so instead of guessing."),
    ('setup-interests', S3 + '58-setup-interests-sheet.png', 'New',
     "Built to design p.58: twelve bubbles in the design's order in a 3-column grid, three needed to continue, the count in the foot. The bubbles draw the design's own emoji from the Noto pack (3,750 SVGs, SIL OFL 1.1, pinned 3f09871) through `components/ui/NotoEmoji` — the earlier line-icon deviation is gone; the interface-emoji guardrail still holds because only bubbles the student taps render bitmap art. The picker the same component feeds lists the 3,722 keys the pack can actually draw: flag glyphs are left out rather than shown as empty tiles, and a flag already stored on a reaction keeps its text glyph. Saved on this phone only: there is no interests column, and nothing ranks For You by them yet."),
    ('setup-follow', S3 + '59-setup-follow-sheet.png', 'New',
     "Built to design p.59: the approved directory with the avatar (a photo when the profile has one, initials only when it has none), the name, the Student/Staff role chip, the department · level line, the student's own department first, Connect toggling instantly to Connected, and '3 of 5 · Social Butterfly badge' in the foot. Deferred: there is no follow graph in the schema, so a connection is stored on this phone (gsu:feed-setup) and the other student is not written to. A connections table with two-sided RLS is the work, and it is not in this chapter."),
    ('setup-notifs', S3 + '60-setup-notifs-sheet.png', 'New',
     "Built to design p.60: the orange hero with the design's vibrating bell, the value line (chats instant, 3 a day at most), three preview notifications at 7:30 / 1:00 / 8:00, Turn on notifications and Not now. Turn on opens 62 only after this screen, which is the design's whole point. No switch."),
    ('setup-done', S3 + '61-setup-done-sheet.png', 'New',
     "Built to design p.61: the gold hero with the design's confetti mark (our own DsConfetti — lucide 0.546 has no Confetti or PartyPopper export), Social Butterfly with a NEW pill, and one button, Open my feed, landing on For You; the design has no permissions button, so neither does the screen. Open: the subtitle carries the flow's real counts (6 courses · 4 interests · 3 connections); the design's '240 posts, 18 moments and 3 notices' cannot be true for a new account and is not printed."),
    ('perm-push', S3 + '62-perm-push-sheet.png', 'Rebuild',
     "Built to design p.62: the 288 px alert, the design's title and body, Don't Allow and a bold Allow over a dimmed hero. Allow is real: pushEnable() asks the browser, registers the device and mints the token; a refusal goes to 67 and never blocks the flow. The app's old 'Stay in the loop' sheet still exists for the rest of the app."),
    ('perm-camera', S3 + '63-perm-camera-sheet.png', 'New',
     "Built to design p.63: the blue hero and the camera alert. Allow calls getUserMedia and stops the track straight away; a refusal goes to 68 with the way to carry on."),
    ('perm-photos', S3 + '64-perm-photos-sheet.png', 'New',
     "Built to design p.64 with the indigo hero. Stated plainly in the alert's behaviour: the web has no photo-library permission, so Allow goes on to the feed and the file picker asks for itself when a photo is chosen."),
    ('perm-location', S3 + '65-perm-location-sheet.png', 'New',
     "Built to design p.65: the red hero, 'Allow While Using' calling geolocation.getCurrentPosition — the same read class check-in uses — and 'Never shared with other students' as the design words it."),
    ('add-to-home', S3 + '66-add-to-home-sheet.png', 'New',
     "Built to design p.66: our cap mark in the green tile, three numbered steps, the iPhone · Safari / Android · Chrome segment pre-selected from the user agent, Done and Don't show again — and one sheet at a time: the push pre-prompt now stands down while the fill-my-feed flow owns the screen, so this state is the install sheet alone, as the design draws it. Open: the app's existing install gate (PwaInstallGate) still owns the automatic prompt; this screen is the Settings door and the flow's last step."),
    ('perm-push-off', S3 + '67-perm-push-off-sheet.png', 'Extend',
     "Built to design p.67: the gold banner, 'Notifications are off', what is missed, Open Settings (the real nativeSettingsOpener) and Maybe later, with the exact path 'Settings › GSU Connect › Notifications › Allow Notifications' written underneath. Built with no back chevron and no go-to-feed button, over the real tab bar the design draws under it (Home active). Deviation, stated: the design also draws this as a small banner on Home, and the Home rebuild (69) does put one there; the design's Chats badge is absent because the fixture has no unread chats."),
    ('perm-denied-set', S3 + '68-perm-denied-set-sheet.png', 'New',
     "Built to design p.68, with one stated deviation: the design draws the composite of all three refusals, so each refusal is its own screen here — three captures, ?setup=denied&kind=mic|photos|location (mic in this sheet, photos and location in 68-refused-photos-*.png and 68-refused-location-*.png) — and it prints only the permission that was actually refused — microphone red, photos blue or location orange — because a state sheet is a design reference and an app screen shows the one real state. Each card says what stops working, with Open Settings and the way to carry on without it (Type a message instead, Use the camera, Type a code); the two actions wrap instead of clipping at 320. Nothing is lost by refusing, and the foot says so."),
]

S4 = '/comparison/design-vs-app/home/app/'

# Chapter 04 replaces the chapter-01 guesses for 69-111 with the real build.
CURATED += [
    ('home-foryou', S4 + '69-foryou-sheet.png', 'Rebuild',
     "Built to design p.69: avatar, the cap mark and the name at the top, search and bell on the right, the three tabs with the green rule under For You, the moment strip, the green TODAY card, then the feed. Deviation, stated: the design's four rings are five here when there are five moments, and the strip's own ring says 'Your moment'. The gold 'Notifications are off' banner now lives here too (design p.67) — it was a screen in Chapter 03 and this is the banner it promised. Open: the design draws a sponsored card in the feed; that row (95) stays dark at launch."),
    ('home-foryou-anon', S4 + '70-anon-sheet.png', 'Keep',
     "Already in the app and kept as it is: the anonymous card keeps its indigo face, its 'ANONYMOUS' label and the 'Hidden from students · disappears in 5 days' line under the reactions. What Chapter 04 adds is the spacing rule — never two anonymous posts back to back, never one inside Connections — so the For You feed in these shots is the real merge of named and anonymous posts, not a separate tab."),
    ('home-following', S4 + '71-connections-sheet.png', 'New',
     "Built to design p.71: the Connections tab is now its own feed filtered to the people this student connected, with the tabs still in place. A connection is stored on this phone (gsu:feed-setup, Chapter 03) and the post rows carry no author id, so the filter joins on the author's name from approvedUsers — the same name the card prints. Consequence, stated plainly: two students with the same name are one filter key until there is a connections table. Open: no connections table, so this is a device-local list, not a two-sided follow."),
    ('home-campus', S4 + '72-campus-sheet.png', 'Extend',
     "The Campus tab exists and renders the stream, and when there is nothing in it it says so — 'Nothing from your offices or classes yet' with a door to the notice board — instead of an empty white page. Open: the design scopes this tab to the student's department and offices; ours is not scoped yet, so a quiet campus looks the same as a campus with nothing for this student. Department scoping is row 104 and it is not built."),
    ('home-loading', S4 + '73-loading-sheet.png', 'Keep',
     "Already in the app: the skeleton card with its grey bars; the capture is the pure loading state — the events read is empty, so no Today card sits beside the skeleton, as the design shows and 'See my posts' underneath, held until the first page lands. Kept because the design asks for the same shape and the app's shimmer already costs nothing new."),
    ('home-refresh', None, 'Extend',
     "Already in the app and owned by the primary stage rather than one screen: usePullToRefresh measures the drag only at the very top, rubber-bands it, arms past the threshold and refreshes on release, and the indicator is a 40 px glass pill with a chevron. The capture harness asserts the real element (data-testid=pull-to-refresh, data-state=armed at threshold, opacity 1) but the frame it took does not show the pill, so the visual difference stands unstated as verified: the design draws a spinning GSU mark with the words 'Updating the gist…', the app draws a chevron pill. Not shot, so not claimed as matching."),
    ('home-newposts', None, 'New',
     "Not built. The design's 'New posts' pill at the top of the feed — appears while you are reading, tap to jump — has no equivalent: the feed refetches on pull only, and nothing counts posts that arrived while you scrolled. It is a small piece of work (a cursor and a counter), not a redesign."),
    ('home-reactions', S4 + '76-reactions-sheet.png', 'Extend',
     "Shot to design p.76 at both widths and both themes: reactions are real rows — tapping one writes a reaction and the count moves. The named card carries six (👍 ❤️ 😂 😮 🙏 🔥), the anonymous card the design's own three (🔥 😂 💀), and the strip sits under the card as the design places it. Difference, stated plainly: the design puts five reactions behind a long-press picker that slides under the thumb; the app shows its reactions inline on the card and has no long-press picker, so the gesture the row is drawn for does not exist. Open: no picker, and the reaction sets differ (six named, three anonymous)."),
    ('home-like-burst', None, 'Extend',
     "Already in the app, verified in source rather than shot: a double-tap on a post's media likes it and plays DoubleTapHeart, reusing the same gx-heart-pop animation the Moments viewer uses, with the haptic on the gesture. Not captured in this pass, so the burst's timing against the design's particles is unverified; the design's particle spray has no counterpart."),
    ('post-menu', '/comparison/design-vs-app/home/app/78-menu-sheet.png', 'Extend',
     "Shot to design p.78: the sheet a tap on ⋯ opens — 'Post options', Confession · 26 Dec, then Open full post, Share post, Copy link, Not interested and Report post, with Report one tap away and Not interested above it as the softer choice. Difference, stated: the design's menu also offers Mute and prints the author's name in the title; the app's title is the post's category and date and there is no Mute. Open: no Mute, no Pin, no Edit/Archive on one's own post (rows 97 and 100)."),
    ('share-sheet', S4 + '79-share-sheet.png', 'Extend',
     "Shot to design p.79: 'Share' opens on the post's title line, the four recent classmates as real targets (2E, SF, IS, FA), then Copy link, Mark for resharing, Save on this device and More…. Difference, stated: the design draws WhatsApp and WhatsApp Status as their own branded rows; the app hands those to the phone's own sheet under 'More…' and does not draw a branded image card. Open: no WhatsApp Status card of the app's own."),
    ('report-reasons', S4 + '80-report-sheet.png', 'Extend',
     "Shot to design p.80: the private report sheet — 'Reports are private. Admins review them and may contact you.' over the six reasons (Harassment or bullying, Hate or discrimination, Impersonation, Spam or scam, Misinformation about notices, Something else) with a chevron per row, and the follow-up step that names the chosen reason and asks for confirmation before Send report. Difference, stated: the design routes reports to peer moderators first; the app sends them to the moderation queue the schema actually has. Open: no self-harm branch (row 81) and no moderator-first routing."),
    ('report-selfharm', None, 'New',
     "Not built. The design's branch that changes the sheet when the reason is self-harm — a red card, 'We are here for you', the counselling line and a call button — does not exist. Today every reason is a plain row, so a self-harm report is filed with no different words. This is the one row in Chapter 04 that is a duty, not a decoration, and it should be the first thing built next."),
    ('report-done', None, 'New',
     "Not built as the design draws it. Reporting files the row and shows a toast; there is no 'Thanks, we got it' screen with the review window and the 'Block Amina too' offer. Open: the admin console does review these (its queue is real), so the report itself is not lost — only the confirmation is missing."),
    ('block-confirm', None, 'New',
     "Not built. There is no block: no confirm card, no blocked list, no filter on the feed. 'Not interested' hides a post for this device only (lib/postEngagement), which is the nearest thing and not the same promise."),
    ('home-offline', None, 'New',
     "Not built. The design's offline strip — 'You are offline, showing what we have' — has no equivalent in the feed; the harness captured the loading skeleton with the network cut, which is what a student would actually see. The app knows about online state elsewhere (the check-in and chat screens), so this is a strip and a cache read, not new plumbing."),
    ('home-poll', None, 'Extend',
     "The poll card is real and it is one component with two states, both shot in this batch: before a vote it draws the three option wells inert with 'Results show after you vote' under them (row 90), and once the vote is cast the chosen well fills at its percentage with a tick and the line ends '· You voted' (row 91). Difference, stated: the design's p.85 frame shows percentages while the poll is still open to the viewer; the app refuses to print a percentage until the viewer has voted, so that frame is reachable here only after voting."),
    ('post-multi', None, 'New',
     "Not built. A post carries one mediaUrl, so there is no carousel, no page dots and no '1 / 3' counter. The design's multi-image card is a schema and a component away, and neither was in this chapter's budget."),
    ('post-video', None, 'New',
     "Not built. The feed renders images only — there is no <video> in ConfessionsView — so the design's video card with its play button and duration is not there. Moments play video; the feed does not."),
    ('post-voice-text', None, 'New',
     "Not built. No voice note in a post, no transcript line under it. Chats record voice; the feed does not carry it."),
    ('post-cards', None, 'Keep',
     "Already in the app and kept: the post card's frame — author row with role chip and department line, the body, then the reaction row under a hairline — is the design's frame. The three-dot menu on the right is the menu row 78 opens from the card surface."),
    ('poll-before', S4 + '90-poll-before-sheet.png', 'Extend',
     "Shot to design p.90: the poll before a vote — the three option wells unfilled, the count line under them reading '3 votes · 2d left · Results show after you vote', and the action row beneath. The bars are inert until the vote is cast, exactly as the design draws it. Difference, stated: the design's own frame has five hundred votes and '41%' hidden in the wells; the app prints no percentage until the vote is cast, which is the same rule stated more strictly."),
    ('poll-final', S4 + '91-poll-final-sheet.png', 'Extend',
     "Shot to design p.91: the same poll with the vote cast in front of the camera — the chosen well filled at its percentage with a tick, the others greyed, and the count line now ending '· You voted'. Difference, stated: the design's finished state says 'Final results' when the poll closes; the app says 'You voted' while it is open and 'Final results' only once the close time has passed, so this frame is the open-and-voted state."),
    ('reshare-sheet', None, 'Extend',
     "Built as the same PostShareSheet the feed's Share post opens — send to a chat, copy link, native share. Open: the design's reshare sheet adds 'Quote post' and 'Repost to my profile'; neither is there, which is row 93."),
    ('reshare-quote', None, 'New',
     "Not built. There is no quote post: a share attaches a link, it does not put the other student's words inside your own card. The schema has no parent id on a confession."),
    ('post-reshared', None, 'New',
     "Not built. The design's card that wraps another post in a frame with 'Reshared from Amina' has nothing behind it — see 93. Nothing in the feed renders a nested post today."),
    ('home-sponsored', None, 'Flag',
     "Behind the `sponsored_posts` switch, dark at launch. The card component and its data path exist (Chapter 12 built the sponsor card), and the feed will draw it the moment the switch is on; until then For You has no sponsored slot, which is why the design's Mama Put card is absent from the p.69 shots."),
    ('home-empty-following', S4 + '96-connections-empty-sheet.png', 'New',
     "Shot to design p.96: the Connections tab with nobody connected — the two-figure mark, 'No connections yet', the sentence that explains what the tab shows, and Connect people as the door back into Fill my feed. Difference, stated: the design's empty state is drawn inside the feed; the app's is the tab's own frame, with the tabs still in place above it."),
    ('post-own-menu', None, 'Extend',
     "Not built for students. Walking every ⋯ on the feed during this pass, none offered Edit, Delete, Archive or Pin: the app shows Delete post only to a moderator (isAdmin), so a student's own post has no menu of its own at all. The design's own-post menu is therefore absent, not merely different. Needed: an owner branch in the post menu with Edit, Pin and Delete, and the ownership check that opens it."),
    ('post-delete-confirm', None, 'Keep',
     "Already in the app, for moderators only: choosing Delete post swaps the menu for the inline confirm ('Delete this post for everyone? This cannot be undone.') with Cancel and a red Delete. A student cannot reach it, because the student's menu has no Delete (row 97), so the design's confirmation is real but unreachable to the person it is drawn for."),
    ('post-recently-deleted', None, 'New',
     "Not built. No undo strip after deleting, no five-second window. The delete is immediate and the row is gone; the design's 'Post deleted · Undo' is a toast the app does not have."),
    ('post-archived', None, 'New',
     "Not built. No archive flag on a confession and no 'Archived' state on the card, so hiding your own post from the feed is not a thing the app can do without deleting it."),
    ('post-states', None, 'Extend',
     "Partly there: the card already changes for pending, hidden and deleted posts, and the copy differs in each. Open: the design collects those states onto one page as a reference; the app spreads them across the feed, so there is no single place to see them and this chapter captured none of them."),
    ('post-hidden', S4 + '102-hidden-sheet.png', 'Extend',
     "Shot to design p.102: 'Not interested' takes the post out of the feed without a reload and leaves the undo strip — 'Post hidden for this session. Undo' — where the card was, so the row is the real action and its real result, not a drawing. Difference, stated: the design's frame keeps the hidden card visible with its 'Hidden · Undo' affordance; the app removes the card and puts the affordance in a strip, and the hiding is device-local for the session (lib/postEngagement), not a server flag."),
    ('home-hashtag', None, 'New',
     "Not built. Hashtags in a body are not links and there is no tag view; tapping a # in a post does nothing today."),
    ('home-dept', None, 'New',
     "Not built. No department feed and no department selector on Campus — the tab is the whole campus, unscoped. This is the same gap row 72 records from the other side."),
    ('dept-members', None, 'New',
     "Not built. There is no members list for a department, no count, no 'Follow department' control."),
    ('dept-menu', None, 'New',
     "Not built. No department menu: no mute, no pin, no 'see only my level'. Departments exist as a field on a profile and a filter in setup, nothing more."),
    ('today-states', None, 'Extend',
     "Partly there: the green TODAY card is real and it renders a class with its code, title, venue and start ('Starts in 439 min'), and it disappears when the day has no classes. Open: the design's three states — now, next, done for today — are not distinguished; ours is one card, and the empty state is simply absent rather than saying 'No classes today'."),
    ('feed-exam-mode', None, 'New',
     "Not built. There is no exam-week feed mode: nothing narrows the feed, no banner, no 'quiet hours'. The design's exam mode is a switch on the feed and the app has no switch to hang it on."),
    ('feed-ends', S4 + '109-ends-sheet.png', 'Keep',
     "Shot to design p.109: the end of the feed — 'You're all caught up. Go to class.' under the last card, See my posts as the door to your own, and the Top of Pulse pill that appears once the page is far enough down to need it. Already in the app, kept because the design's end card carries the same sentence."),
    ('feed-order', None, 'New',
     "Not built. The feed's order is newest-first with the anonymous spacing rule applied on top; there is no ranked order, no reason line ('Because you follow Amina') and no way to choose. The design's order row describes a ranking the app does not attempt."),
    ('home-pending', None, 'New',
     "Not built as a Home state. A pending submission exists and shows a 'Pending review' (Review soon) note on its own card, so the student is not lied to — but there is no feed banner counting what is waiting, which is what the design's row asks for."),
]

SHEET_CAPTION = {
    'home-foryou': 'Chapter 04 · 69 — one screen, four real states: 375 and 320 wide, light and dark, captured from the running app.',
    'home-foryou-anon': 'Chapter 04 · 70 — the anonymous card in place in the merged feed, at both widths and both themes.',
    'home-following': 'Chapter 04 · 71 — Connections, filtered to the people this student connected, four states.',
    'home-campus': 'Chapter 04 · 72 — Campus with nothing in it, which is the honest state of an unscoped campus feed.',
    'home-loading': 'Chapter 04 · 73 — the skeleton, held until the first page lands.',
    'post-menu': 'Chapter 04 · 78 — the anchored menu a 430 ms press opens, at both widths and both themes.',
    'report-reasons': 'Chapter 04 · 80 — the report sheet over the feed, reasons and all.',
    'home-empty-following': 'Chapter 04 · 96 — Connections with nobody in it yet, and the door back into setup.',
    'feed-ends': 'Chapter 04 · 109 — the end of the feed, in all four states.',
    'splash': 'GSU Connect · 1 — design in light and dark, then the real build at 375 and 320, light and dark. The splash is one wash in both themes.',
    'onb-1': 'GSU Connect · 2 — design in light and dark, then the real build at 375 and 320, light and dark. The three photographs are the design\'s own files. Under 700 px tall the collage scales as one piece so the copy and the button never collide.',
    'onb-2': 'GSU Connect · 3 — design in light and dark, then the real build at 375 and 320, light and dark. The quote mark, the reaction counts, the reaction glyphs, the menu dots and the mask watermark are the design\'s; the cards are the 20 px shorter ones described above, and at 320 the whole block scales as one piece.',
    'onb-3': 'GSU Connect · 4 — design in light and dark, then the real build at 375 and 320, light and dark. The check-in tile is the design\'s bright green in both themes, the Registry row sits in the design\'s gold ring with the design\'s gold seal, and the streak line holds one line at 375.',
    'auth-welcome': 'GSU Connect · 5 — design in light and dark, then the real build at 375 and 320, light and dark.',
    'guest-home': 'GSU Connect · 6 — design in light and dark, then the real build at 375 and 320, light and dark. The feed is the database\'s own public posts; skeleton, empty and failed are captured separately as real states.',
    'guest-gate': 'GSU Connect · 7 — design in light and dark, then the real build at 375 and 320, light and dark. The sheet opens over the real feed, not the design\'s placeholder skeleton, and the comment door is captured on its own sheet.',
    'login-lookup': 'GSU Connect · 8 — design in light and dark, then the real build at 375 and 320, light and dark. The preview is the post the link pointed at; a removed or non-public post gets its own card.',
    'signin': 'GSU Connect · 9 — design in light and dark, then the real build at 375 and 320, light and dark. Captured with ?faceid=1 so the installed app\'s biometric door shows; on the website the door is not drawn.',
    'signin-typing': 'GSU Connect · 10 — design in light and dark, then the real build at 375 and 320, light and dark, with the ID focused and typed. The keyboard itself belongs to the phone.',
    'signin-error': 'GSU Connect · 11 — design in light and dark, then the real build at 375 and 320, light and dark, after three failed attempts: the same words as the design, and the ID still there.',
    'human-check': 'GSU Connect · 12 — design in light and dark, then the real build at 375 and 320, light and dark, with `security_captcha_enabled` answered on. At launch the same switch is off and this screen is never reached.',
    'signout-system': 'GSU Connect · 13 — design in light and dark, then the real build at 375 and 320, light and dark. The design dims a skeleton; the app dims the sign-in room the alert returns to.',
    'faceid': 'GSU Connect · 14 — design in light and dark, then the real build at 375 and 320, light and dark. Previewed with ?faceid=1: the card is drawn for the installed app only, and its title and button take the phone\'s own name for the sensor.',
    'setup-courses': 'GSU Connect · 57 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?setup=courses. The register is ours; a department we hold no register for opens empty.',
    'setup-interests': 'GSU Connect · 58 — design in light and dark, then the real build at 375 and 320, light and dark, after four bubbles are tapped. Line icons replace the design\'s emoji, which the design system bans.',
    'setup-follow': 'GSU Connect · 59 — design in light and dark, then the real build at 375 and 320, light and dark, after three connects. The people are the approved directory, not the design\'s sample names.',
    'setup-notifs': 'GSU Connect · 60 — design in light and dark, then the real build at 375 and 320, light and dark.',
    'setup-done': 'GSU Connect · 61 — design in light and dark, then the real build at 375 and 320, light and dark, showing the flow\'s own counts.',
    'perm-push': 'GSU Connect · 62 — design in light and dark, then the real build at 375 and 320, light and dark. Allow really asks the browser; nothing is granted in the capture.',
    'perm-camera': 'GSU Connect · 63 — design in light and dark, then the real build at 375 and 320, light and dark.',
    'perm-photos': 'GSU Connect · 64 — design in light and dark, then the real build at 375 and 320, light and dark. The web has no photo-library permission, and the screen does not pretend it does.',
    'perm-location': 'GSU Connect · 65 — design in light and dark, then the real build at 375 and 320, light and dark.',
    'add-to-home': 'GSU Connect · 66 — design in light and dark, then the real build at 375 and 320, light and dark. The browser segment follows the phone that opened it.',
    'perm-push-off': 'GSU Connect · 67 — design in light and dark, then the real build at 375 and 320, light and dark. The design puts this banner on Home; ours is a screen until Chapter 04 rebuilds Home.',
    'perm-denied-set': 'GSU Connect · 68 — design in light and dark, then the real build at 375 and 320, light and dark, with the three refusals and the way past each.',
    'su-graduate': 'GSU Connect · 25 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=role-graduate.',
    'su-id': 'GSU Connect · 26 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=matric.',
    'su-id-format': 'GSU Connect · 27 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=matric-wrong.',
    'su-id-exists': 'GSU Connect · 28 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=matric-taken.',
    'su-details': 'GSU Connect · 29 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=details.',
    'su-photo-sheet': 'GSU Connect · 30 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=photo.',
    'su-dept-list': 'GSU Connect · 31 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=departments.',
    'su-level-list': 'GSU Connect · 32 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=levels.',
    'su-handle-taken': 'GSU Connect · 33 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=handle.',
    'su-email': 'GSU Connect · 34 — design in light and dark, then the real build at 375 and 320, light and dark, opened with ?signup=recovery.',
}

CUR = {d: (a, v, n) for d, a, v, n in CURATED}

VERDICT_ORDER = ['Keep', 'Extend', 'Rebuild', 'Move', 'New', 'Flag', 'Fix']
FLOW_ORDER = ['onboard', 'auth', 'setup', 'home', 'post', 'pulse', 'create', 'moments', 'explore', 'chats',
              'campus', 'checkin', 'profile', 'notifs', 'settings', 'states', 'admin', 'staff', 'fun',
              'market', 'partners', 'android']

FLOW_NOTE = {
    'onboard': 'Splash, welcome and the one decision. Small chapter, but it sets the tone for the rest.',
    'auth': 'The widest chapter in the atlas: matric sign-in, recovery, and three sign-up routes through to the waiting room.',
    'setup': 'What happens after sign-up while an account is in review, and the first-run permission prompts.',
    'home': 'For You, Connections and Campus, the post card family, and every menu a post opens.',
    'post': 'One post in full: replies, quoting, and the report path.',
    'pulse': 'The anonymous side: whispers, heat, and what a comment may and may not carry.',
    'create': 'The composer, the poll builder, the whisper composer and the camera.',
    'moments': 'Moments, official notice stories and Clips, plus what a creator earns from a Clip.',
    'explore': 'People, filters, search, notifications and the create menu.',
    'chats': 'The chat list, the thread itself, and everything a long-press opens.',
    'campus': 'Timetable, notices, library, GPA, study partners and the focus room.',
    'checkin': 'The live code, the roster and what a wrong code says.',
    'profile': 'Your profile, your card, and what other people see.',
    'notifs': 'The bell, the list, and where a notification takes you.',
    'settings': 'Account, privacy, appearance, data and the end of the account.',
    'states': 'Dark, offline, empty, loading, failed, and the small phone.',
    'admin': 'The console: queue, reports, roles, departments, features, audit and crashes.',
    'staff': 'The lecturer and class-rep tools: notices, check-in, and the radar.',
    'fun': 'Clash, Daily Drop, streaks, points, badges, stickers, Spotlight, live rooms and Wrapped. All new, all dark.',
    'market': 'Marketplace, ride share and events with their tickets. Two of the three are dark at launch.',
    'partners': 'The partner portal and the deals students see. Dark at launch.',
    'android': 'The parts of the design that only exist on Android.',
}


def note_for(scr):
    """Returns (app_id, verdict, note)."""
    sid = scr['id']
    if sid in CUR:
        return CUR[sid]
    key = SWITCH_OF.get(sid)
    if key and not FEAT[key]['on_at_launch']:
        return (None, 'Flag',
                f'Behind the `{key}` switch, dark at launch. Built in full, shipped hidden, so it can be turned on without a rebuild.')
    if sid in PAIRS:
        aid, sc = PAIRS[sid]
        title = APPB[aid]['title']
        if sc >= 0.85:
            return (aid, 'Extend', f'The app has this screen (“{title}”). Bring it to the design, state for state.')
        if sc >= 0.68:
            return (aid, 'Rebuild', f'The app does this job in “{title}” with a different layout. Rebuild to the design.')
        return (aid, 'Rebuild', f'Possible twin: “{title}”, matched by name. Confirm it by eye before building this row.')
    flow = scr['flow']
    where = ', '.join(SEC_SHORT[s] for p in FLOW_SECTIONS.get(flow, []) for s in SECTIONS if s.startswith(p))
    if where:
        return (None, 'New', f'No screen in the app does this. The nearest area is {where}; build it new.')
    return (None, 'New', 'Nothing in the app today. Build it new.')


_missing_designs = []


def fig(path, caption, cls, required=False):
    if path and os.path.exists(path):
        return (f'<figure class="{cls}"><img src="{path}">'
                f'<figcaption>{html.escape(caption, quote=False)}</figcaption></figure>')
    if required:
        # A missing design panel used to return '' and leave the page without its
        # left half while the build still exited 0 — 61 figures for 667 rows went
        # out that way. Collect and fail at the end instead of shipping it.
        _missing_designs.append(path or '<no path>')
    return ''


def sheet_caption(scr):
    """The line under a full-width sheet, per row."""
    if scr['id'] in SHEET_CAPTION:
        return SHEET_CAPTION[scr['id']]
    return (f'GSU Connect · {scr["no"]} — design in light and dark, then the real build at '
            '375 and 320, light and dark: the same four app states, captured one at a time and '
            "shown side by side under the design's own sheet. No screen in the app stacks them.")


def esc(s):
    return html.escape(str(s), quote=False).replace('`', '')


ROWS = collections.OrderedDict()
for fid in FLOW_ORDER:
    rows = []
    for scr in [x for x in SCREENS if x['flow'] == fid]:
        aid, verdict, note = note_for(scr)
        rows.append((scr, aid, verdict, note))
    ROWS[fid] = rows

TOTAL = sum(len(v) for v in ROWS.values())
assert TOTAL == len(SCREENS), (TOTAL, len(SCREENS))

o = []
w = o.append
all_verdicts = collections.Counter(v for rows in ROWS.values() for _, _, v, _ in rows)
paired = sum(1 for rows in ROWS.values() for _, a, v, _ in rows if a)
flagged = all_verdicts['Flag']
switch_bf = [f for f in REGISTRY if any(SWITCH_OF.get(x['id']) == f['key'] for x in SCREENS)]

w(f'''<header>
<p class="date">GSU Connect · the final design against the app · every screen · December 2026</p>
<h1>All {len(SCREENS)} design screens, one row each</h1>
<p class="lead">The final design is the goal. This file lists every screen of it — {len(SCREENS)} of them across {len(FLOW_ORDER)} chapters — beside the app screen that does the same job today ({len(APP)} app screens were captured), or beside the switch that keeps it hidden, or with “nothing yet” where the app has no such screen.</p>
</header>
<div class="rule"><b>The one rule.</b> Unless a screen is listed in the switch system (next page), it must end up with a matching screen in our app. A switch-covered screen may stay unmatched for now — but the code for it is still built, behind its switch, and the row here says which switch.</div>
<h2 id="method">How to read a row</h2>
<ol class="top">
<li><b>Left.</b> The design screen, exactly as drawn, numbered the way the atlas numbers it.</li>
<li><b>Middle.</b> The app screen that does that job today, or a dashed box: “nothing yet”, “behind a switch”.</li>
<li><b>Right.</b> The verdict, what the work is, and the design's own one-line description.</li>
</ol>
<h3>The verdicts</h3>
<dl class="key">
<dt><span class="tag keep">Keep</span></dt><dd>Behaviour is already right. Only the new tokens change it.</dd>
<dt><span class="tag extend">Extend</span></dt><dd>The screen exists. The design adds states, controls or wording to it.</dd>
<dt><span class="tag rebuild">Rebuild</span></dt><dd>The job exists in the app but the layout is different. Build it again to the design.</dd>
<dt><span class="tag move">Move</span></dt><dd>It exists, in the wrong place: a tab becomes a page, a page becomes a tab.</dd>
<dt><span class="tag new">New</span></dt><dd>Nothing in the app does this. New work, not a restyle.</dd>
<dt><span class="tag flag">Flag</span></dt><dd>Behind a switch, dark at launch. Built in full, shipped hidden, turned on later.</dd>
<dt><span class="tag fix">Fix</span></dt><dd>The design itself is wrong in a small way. I change as little as possible and log it on the last page.</dd>
</dl>
<h3>What counts as finished</h3>
<dl class="key"><dt>Layout</dt><dd>Same order, spacing within 2 px, same radii (22 for cards, 40 for sheets and pills).</dd>
<dt>Type</dt><dd>Inter, the design's sizes and weights. No invented sizes.</dd>
<dt>Colour</dt><dd>The design's green and greys, checked in light and dark. Contrast never below 4.5:1 for text.</dd>
<dt>Words</dt><dd>The design's words, copied. Where a word is wrong or contradicts the Terms, it is fixed and logged.</dd>
<dt>Behaviour</dt><dd>Every control does what the design's notes say, and nothing they do not.</dd>
<dt>Proof</dt><dd>Built, screenshotted at 414 × 868 in light and dark, and set beside the design in this row.</dd></dl>
<p class="note">A middle cell that names an app screen is a <em>proposal</em>, matched on the screen's name. It is confirmed by eye the day that chapter is built, and replaced by the screenshot of what we built. Nothing in this file claims the app already matches a design screen.</p>''')

# ---------------------------------------------------------------- the shell
w('''<h2 id="shell">The shell, as the design draws it</h2>
<p class="intro">Read off the screens themselves, because two things look the same and are not.</p>
<table class="shell"><tbody>
<tr><th>Bottom bar</th><td><b>Home</b> · <b>Explore</b> · <b>Chats</b> (with the unread count) · <b>Campus</b>, in that order, with the create action in the middle. Four destinations, the same four the app has today; the order is all that changes — Home takes the first place Pulse holds, Explore and Chats swap, Campus stays where it is.</td></tr>
<tr><th>Home, inside</th><td>Three tabs above one feed area: <b>For You</b> — posts from anyone, official notices, sponsored deals, and anonymous posts drawn in indigo with a mask label, never more than one in six and never in Connections; <b>Connections</b> — chronological, no anonymous, no algorithm; <b>Campus</b> — official and class content in one calm stream: verified notices, class-group updates, deadlines. “Utility dressed as content.”</td></tr>
<tr><th>Campus, the tab</th><td>Something else entirely: the utility hub, drawn as a dashboard of cards — Today, next class, live badges on each tile, timetable, notices, past questions, GPA, study library, check-in, focus, deals, deadlines. Never a menu of tools.</td></tr>
</tbody></table>
<p class="note">So the design has two things called Campus and they are not the same place. The tab is the toolbox. The tab <em>inside Home</em> is a stream of what offices and classes post. Merging them would put a timetable dashboard inside a feed, and would put notices twice. The app today has only the toolbox; the Home stream is new work.</p>''')

# ---------------------------------------------------------------- switches
w(f'''<h2 id="switches">The switch system</h2>
<p class="intro">{len(REGISTRY)} switches, all in one registry, all readable by the server and the app. {len([f for f in REGISTRY if f['on_at_launch']])} features are on at launch; {len([f for f in REGISTRY if not f['on_at_launch']])} are built dark. A dark feature is not a deleted feature: its tables are created when it is built, its screens are built, and the switch is the only thing between it and a student.</p>
<table class="ledger"><thead><tr><th>Switch</th><th>At launch</th><th>Design screens</th></tr></thead><tbody>''')
for f in REGISTRY:
    n = len(f['screens'])
    when = '<b class="on">on</b>' if f['on_at_launch'] else '<b class="off">dark</b>'
    w(f'<tr><td><b>{esc(f["label"])}</b><br><span class="mono">{esc(f["key"])}</span></td><td>{when}</td>'
      f'<td class="num">{n}</td></tr>')
w(f'''<tr class="tot"><td><b>Total named</b></td><td></td><td class="num">{sum(len(f["screens"]) for f in REGISTRY)}</td></tr></tbody></table>
<p class="note">A screen can be named by two switches — the partner home belongs to both sponsored posts and the portal — so the total is a count of names, not of screens. A dark switch still has to be invisible: no tab, no tile, no deep link, no push type, and the server refuses the write even if somebody forges a request. Each switch has a test that proves it, and the admin screen can flip one without a deploy.</p>''')

# ---------------------------------------------------------------- ledger
w('<h2 id="ledger">The chapters</h2><p class="intro">Every chapter of the design, in build order. “Paired” counts the screens where the app already does the same job; “flagged” counts the ones hidden behind a switch.</p>')
w('<table class="ledger wide"><thead><tr><th>Chapter</th><th>Screens</th><th>Today in the app</th><th>Paired</th><th>Flagged</th><th>Verdicts</th></tr></thead><tbody>')
for fid in FLOW_ORDER:
    rows = ROWS[fid]
    f = FLOWS[fid]
    if not rows:
        continue
    vc = collections.Counter(v for _, _, v, _ in rows)
    p = sum(1 for _, a, _, _ in rows if a)
    fl = vc['Flag']
    where = ', '.join(SEC_SHORT[s] for pr in FLOW_SECTIONS.get(fid, []) for s in SECTIONS if s.startswith(pr)) or 'nothing yet'
    mix = ' · '.join(f'{v} {vc[v]}' for v in VERDICT_ORDER if vc[v])
    w(f'<tr><td><b>{esc(f["title"])}</b></td><td class="num">{len(rows)}</td><td>{esc(where)}</td>'
      f'<td class="num">{p}</td><td class="num">{fl}</td><td class="small">{esc(mix)}</td></tr>')
w(f'''<tr class="tot"><td><b>Total</b></td><td class="num">{TOTAL}</td><td>{len(APP)} app screens captured</td>
<td class="num">{paired}</td><td class="num">{flagged}</td><td class="small">{' · '.join(f'{v} {all_verdicts[v]}' for v in VERDICT_ORDER if all_verdicts[v])}</td></tr></tbody></table>
<p class="note">{TOTAL} design screens. {paired} already have an app screen doing the same job, {flagged} sit behind a switch, and {all_verdicts['New']} are new screens with nothing in the app to start from. Nothing is omitted: every screen of the atlas is in the pages that follow, including the ones that are switched off at launch.</p>''')

# ---------------------------------------------------------------- chapters
for fid in FLOW_ORDER:
    rows = ROWS[fid]
    if not rows:
        continue
    f = FLOWS[fid]
    vc = collections.Counter(v for _, _, v, _ in rows)
    p = sum(1 for _, a, _, _ in rows if a)
    fl = vc['Flag']
    mix = ' · '.join(f'{v} {vc[v]}' for v in VERDICT_ORDER if vc[v])
    w(f'''<section class="chapter" id="{fid}">
<div class="chead"><p class="cnum">Chapter {esc(f["num"])}</p><h2>{esc(f["title"])} <span class="ccount">{len(rows)} screens</span></h2>
<p class="blurb">{esc(f["blurb"])}</p>
<p class="cmeta"><b>{p}</b> paired today · <b>{fl}</b> behind a switch · {esc(mix)}</p>
<p class="cnote">{esc(FLOW_NOTE.get(fid, ""))}</p></div>''')
    w('<table class="grid"><colgroup><col style="width:34mm"><col style="width:38mm"><col></colgroup><tbody>')
    for scr, aid, verdict, note in rows:
        dcap = f'{scr["no"]} · {scr["title"]}'
        left = fig(f'{DSHOT}/{scr["id"]}.jpg', dcap, 'd', required=True)
        sheet = bool(aid and aid.startswith('/') and aid.endswith('-sheet.png'))
        if sheet:
            # A state sheet is one row of real screens shown together in the
            # proof only; the row keeps one real screen and prints the sheet
            # full width underneath.
            base_img = aid.replace('-sheet.png', '.png')
            if not os.path.exists(f'{ROOT}{base_img}'):
                base_img = aid.replace('-sheet.png', '-no-class.png')
            middle = fig(f'{ROOT}{base_img}', f'GSU Connect · {scr["no"]}', 'a')
        elif aid and aid.startswith('/'):
            middle = fig(f'{ROOT}{aid}', f'GSU Connect · {scr["no"]}', 'a')
        elif aid:
            middle = fig(f'{ASHOT}/{aid}.jpg', f'{aid} · {APPBY[aid]["title"]}', 'a')
        else:
            key = SWITCH_OF.get(scr['id'])
            if verdict == 'Flag' and key:
                middle = f'<div class="ph flag"><span>behind the switch<br><b>{esc(key)}</b></span></div>'
            elif verdict == 'Fix':
                middle = '<div class="ph fix"><span>the design needs<br>a door here</span></div>'
            else:
                middle = '<div class="ph"><span>nothing in<br>the app yet</span></div>'
        desc = (scr.get('desc') or '').strip()
        if len(desc) > 175:
            desc = desc[:172].rsplit(' ', 1)[0] + '…'
        txt = (f'<span class="tag {verdict.lower()}">{verdict}</span>'
               f'<p class="cap">{esc(scr["title"])}</p><p>{esc(note)}</p>'
               f'<p class="d">{esc(desc)}</p>')
        if sheet:
            # A state sheet is one page of real screens shown together in the
            # proof only. It gets its own block so the row and the sheet can
            # never land on different pages.
            w('</tbody></table>')
            w(f'<section class="sheetpair"><div class="sp-top">{left}'
              f'<div class="sp-txt txt">{txt}</div></div>'
              f'<figure class="sheet"><img src="{ROOT}{aid}">'
              f'<figcaption>{esc(sheet_caption(scr))}</figcaption></figure></section>')
            w('<table class="grid"><colgroup><col style="width:34mm"><col style="width:38mm"><col></colgroup><tbody>')
            continue
        w(f'<tr><td class="c1">{left}</td><td class="c2">{middle}</td>'
          f'<td class="c3 txt">{txt}</td></tr>')
    w('</tbody></table></section>')

# ---------------------------------------------------------------- deviations
w('''<h2 id="dev">Deviations, and what I changed</h2>
<p class="intro">Where the design is wrong I change as little as possible and write it here, so the architect can see it without being sent back for a redraw.</p>
<table class="dev"><thead><tr><th>Screen</th><th>What the design says</th><th>What I did</th></tr></thead><tbody>
<tr><td>Clip menu (208)</td><td>Drawn, but no button anywhere opens it.</td><td>Added a ⋯ button in the Clip viewer, in the design's own style.</td></tr>
<tr><td>Sound page (209)</td><td>Drawn, no way in.</td><td>Made the sound row under a Clip the door.</td></tr>
<tr><td>Clip comments · write a comment (213)</td><td>Field drawn, no button opens the comment sheet.</td><td>Added the comment button beside the other actions.</td></tr>
<tr><td>Clips viewer (207)</td><td>Bookmark is wired to comments.</td><td>Bookmark saves; comments stay on the comment button.</td></tr>
<tr><td>Post detail (113)</td><td>Menu drawn on other screens, not here.</td><td>Added the ⋯ the rest of the feed uses.</td></tr>
<tr><td>Twelve screens with no entry</td><td>Archived chats, past-question answers, class page menu, class chat extras, saved collections, audit detail, points, streak milestones, contest entry, friends’ Drop, Wrapped not ready, reps and lecturers.</td><td>Each gets an entry point from the screen that logically owns it; listed as each chapter is built.</td></tr>
<tr><td>Campus, twice</td><td>Two different places share the name: the Campus tab (the toolbox) and the Campus tab inside Home (official posts). Easy to read as one.</td><td>Built as two. The tab bar keeps its Campus, the Home stream is new, and nothing is shared between them.</td></tr>
<tr><td>Guest feed (6)</td><td>Cards show a face photo, and the lookup card a verified tick.</td><td>No photo is invented: confessions stores no author photo, so the card draws the app's initials avatar — the same one the signed-in feed draws.</td></tr>
<tr><td>Guest gate (7)</td><td>Drawn over an empty skeleton feed.</td><td>The sheet opens over the real guest feed, because that is the screen the tap happened on.</td></tr>
<tr><td>Share link (8)</td><td>“84 comments and 1.2k reactions are for GSU Connect members.”</td><td>The sentence keeps its shape and drops the figures: an anonymous reader has no grant on reactions or comments, so any number would be made up.</td></tr>
<tr><td>Sign-in (9) · the biometric door</td><td>“Sign in with Face ID”, on the web screen too.</td><td>The label follows the phone, not the drawing: Face ID and Touch ID on iPhone, “Sign in with fingerprint” on Android, “face check” where the sensor only recognises faces. The door is drawn only inside the installed app; a browser tab cannot ask for a finger.</td></tr>
<tr><td>Biometrics (14) · after three misses</td><td>One Face ID card, no way back except Enter Password.</td><td>The OS asks first and may offer the phone passcode; if the sensor is declined three times in the app, the password field takes over and is focused. Enter Password is always one tap away.</td></tr>
<tr><td>The opening feed</td><td>The design opens on a named For You feed with anonymous posts one in six, and Anonymous moves to its own tab.</td><td>Following the design. The app opens on the anonymous feed today; that order is reversed.</td></tr>
</tbody></table>
<p class="note">Nothing on this page is a redesign. Each line is the smallest change that makes the design work.</p>''')

css = '''/* The page margin lives here, in CSS, and nowhere else. Chromium's printToPDF
   margins are overridden by @page, so the old `margin:0` here printed every
   page edge to edge: text sat outside the printable box and a sheet taller
   than the page ran on top of the next heading. 13 mm top / 12 mm sides /
   17 mm foot is the box the footer template is drawn into. */
@page{size:A4;margin:13mm 12mm 17mm}
*{box-sizing:border-box}table.grid tr{break-inside:avoid}
body{font:8.6pt/1.35 Roboto,Helvetica,Arial,sans-serif;color:#161b19;margin:0}
h1{font-size:25pt;line-height:1.06;margin:2pt 0 8pt;font-weight:700;letter-spacing:-.012em}
h2{font-size:16pt;margin:18pt 0 4pt;break-after:avoid;font-weight:700}
h3{font-size:11.5pt;margin:11pt 0 3pt;break-after:avoid;font-weight:700}
p{margin:0 0 5pt}.date{color:#5b6661;margin:0;font-size:8.4pt;text-transform:uppercase;letter-spacing:.06em}
.lead{font-size:11pt;max-width:170mm}.intro{max-width:168mm;color:#3b4440;break-after:avoid}
.note{font-size:8.2pt;color:#5b6661;max-width:170mm;margin-top:5pt}
.rule{margin:10pt 0;padding:8pt 10pt;background:#eef6f1;border-left:2.5pt solid #00694a;font-size:9.4pt;max-width:172mm}
.top{margin:0 0 6pt;padding-left:14pt}.top li{margin:0 0 3pt}
.key{display:grid;grid-template-columns:22mm 1fr;gap:2.5pt 0;margin:0 0 4pt}dt{font-weight:700}dd{margin:0;font-size:8.4pt}
table{width:100%;border-collapse:collapse;table-layout:fixed}
td,th{text-align:left;vertical-align:top;padding:3pt 5pt 3pt 0;border-bottom:.5pt solid #dde2df}
th{font-size:7.6pt;color:#5b6661;font-weight:500;border-bottom:.9pt solid #9aa5a0}
tr{break-inside:avoid}thead{display:table-header-group}
.ledger th:nth-child(1){width:52mm}.ledger th:nth-child(2){width:14mm}.ledger th:nth-child(3){width:20mm}
.wide th:nth-child(1){width:38mm}.wide th:nth-child(2){width:12mm}.wide th:nth-child(3){width:36mm}
.wide th:nth-child(4){width:12mm}.wide th:nth-child(5){width:12mm}
.num{font-weight:700;color:#00694a;text-align:right;padding-right:3mm}
.small{font-size:7.4pt;color:#4a534f}
.tot td{border-top:.9pt solid #9aa5a0;border-bottom:0}
.on{color:#00694a}.off{color:#8a5a00}.mono{font-family:ui-monospace,Menlo,monospace;font-size:7pt;color:#5b6661}
.dev th:nth-child(1){width:36mm}.dev th:nth-child(2){width:62mm}
.shell{width:100%;border-collapse:collapse}.shell th{width:26mm;text-align:left;vertical-align:top;font-size:8.2pt;color:#00694a;border-bottom:.5pt solid #dde2df;padding:4pt 6pt 4pt 0}
.shell td{border-bottom:.5pt solid #dde2df;padding:4pt 0;font-size:8.6pt}
.chapter{break-before:page}
.chead{border-top:2pt solid #00694a;padding-top:5pt;margin-bottom:6pt}
.cnum{font-size:8pt;letter-spacing:.1em;text-transform:uppercase;color:#00694a;margin:0 0 1pt;font-weight:700}
.chead h2{margin:0 0 3pt}.ccount{font-size:9pt;color:#5b6661;font-weight:400}
.blurb{font-size:9.4pt;max-width:168mm;color:#2b332f}
.cmeta{font-size:8.2pt;color:#5b6661}.cmeta b{color:#161b19}
.cnote{font-size:8.2pt;color:#4a534f;font-style:italic;max-width:168mm;margin-bottom:2pt}
.grid{table-layout:fixed;width:100%;border-collapse:collapse;margin-top:2pt}
.grid td{border-bottom:.5pt solid #e6eae8;vertical-align:top;padding:4pt 2pt 5pt 0}/* 1.5 pt of right gutter, as on .sp-txt: the last glyph of a wrapped line
   must not sit on the 12 mm guide. */
.grid td figcaption{padding-bottom:1pt}
.grid td.c1{width:34mm}.grid td.c2{width:38mm;padding-left:4mm}.grid td.c3{padding-left:4mm}
.grid th{border:0}
figure{margin:0}
figure img{width:34mm;display:block;border-radius:1.6mm;border:.4pt solid #dde2df}
.sheetpair{break-inside:avoid;border-bottom:.5pt solid #e6eae8;padding:4pt 0 5pt}
.sheetpair .sp-top{display:flex;gap:4mm;align-items:flex-start}
.sheetpair .sp-top figure img{width:34mm}
.sheetpair .sp-txt{flex:1;/* Chromium's text column ends on the 12 mm guide, and a justified line's
   last glyph advance can land a fraction of a point past it. The 2 pt
   gutter keeps every glyph box inside the margin instead of on it. */
padding-right:2pt}
figure.sheet{margin-top:3pt}
figure.sheet img{width:100%;display:block;border-radius:1.6mm;border:.4pt solid #dde2df}
figure.sheet figcaption{font-size:6.8pt;color:#5b6661;margin-top:2pt;line-height:1.25;padding-right:2pt}
figcaption{font-size:6.6pt;color:#5b6661;margin-top:1pt;line-height:1.2}
.ph{width:34mm;aspect-ratio:414/868;border:.6pt dashed #c3cbc7;border-radius:1.8mm;display:flex;align-items:center;justify-content:center;text-align:center;font-size:6.8pt;color:#9aa5a0;padding:3pt;line-height:1.3}
.ph.flag{border-color:#e0cfa8;color:#8a5a00;background:#fdf8ee}
.ph.fix{border-color:#e2b9c8;color:#8a2f52;background:#fdf3f6}
.cap{font-weight:700;font-size:8.8pt;margin:1.5pt 0 2pt;color:#161b19}
.txt p{font-size:8pt;margin:0;color:#2b332f}
.txt p.d{margin-top:3pt;font-size:7.4pt;color:#5b6661;line-height:1.3}
.tag{display:inline-block;font-size:6.8pt;font-weight:700;border-radius:1.6mm;padding:.6pt 3.4pt;white-space:nowrap;text-transform:uppercase;letter-spacing:.03em}
.rebuild{background:#dff0e8;color:#00573d}.new{background:#e4e9f7;color:#2b4185}.extend{background:#fdf0d9;color:#7a4b00}
.keep{background:#eceff0;color:#3f4a46}.move{background:#f3e6f7;color:#6b2c7d}.flag{background:#f6e7cd;color:#7a4b00}
.fix{background:#fbe4ec;color:#8a2f52}'''

if _missing_designs:
    sys.exit(
        '✗ ' + str(len(_missing_designs)) + ' design thumbs are missing, so the document would print '
        'without its design panels (the failure mode that shipped 61 figures for 667 rows).\n'
        '  First few: ' + ', '.join(_missing_designs[:5]) + '\n'
        '  Produce them: python3 comparison/tools/signup/thumbs.py\n'
        '    (780x1688 design PNGs -> 200 px JPEGs in ' + DSHOT + ')'
    )

open(OUT, 'w').write(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Design against the app</title>'
    f'<style>{css}</style></head><body>{"".join(o)}</body></html>')

print('rows', TOTAL, 'paired', paired, 'flagged', flagged, dict(all_verdicts))
print('pages will follow')
