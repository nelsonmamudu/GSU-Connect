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
"Rebuilt to design p.21 and re-measured against the frame on pass 3: the plate is byte-identical to a "
"fresh render of the frame's markup, so its DOM is the reference of record, and the app now carries it. "
"The nav is the frame's 54 px page inset over a 48 px row inset 16, the chevron's ink at x 8, '1 of 6' at "
"13 px; one green step segment at y 102. The title is 32/700 on 35.2 at x 24 y 130 (was 35 px at x 20, which "
"wrapped to two lines at 375 where the Book keeps one); its ink is 298 device px against the frame's 311. The "
"subtitle is 16 px on 22 and holds the Book's two lines ('…badge and what / you can do.') by capping the line "
"at 310 inside the frame's own 342 column, because our face is narrower. The four cards are the frame's "
"350 x 101 / 80 / 80 / 101 at y 237.2 / 350.2 / 442.2 / 534.2 with a 24 radius, 16 padding and gap, 48 tiles "
"at x 36 carrying 26 px marks at x 47, titles at 18 px and subtitles at 14 px in the frame's 214 column, and a "
"24 px indicator flush at x 330 — it sat at 22 px 11 px off the edge before, and the tiles were 52. "
"'Matric number · reviewed in under 24h' is held to 196 px so it breaks after 'in' as the page does. "
"'Not admitted yet? Wait in a read-only space' no longer prints a double hyphen: the earlier soft hyphen after "
"the hard one drew 'read--only', and the plain hyphen is already the break the page uses. Continue sits at the "
"frame's y 758 (bottom inset 34, also the real iOS inset) with its 17 px label, and prints all six of the row's "
"controls: back, the four cards and Continue land on the matric entry, the lecturer, staff and applicant pages "
"and the matric entry. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, "
"helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour "
"departure. In dark the selected card's fill is the page's #072217 with its 2 px green ring, the unselected "
"cards are its #1D1D1F, and the check inside the green circle is black. At 320 the chapter keeps its own "
"tighter reflow (the page prints no 320 frame): 28 px title, 42 tiles, all four cards above the foot; the "
"Applicant subtitle breaks after 'in' there and after 'a' at 375, because the capture column is 199 px against "
"the page's 214 and the line needs 201.5. Round 36: gating that title to the frame\'s numbers had a leak \u2014 `letterSpacing: narrow ? undefined : \'-0.03em\'` overrode the spread instead of leaving it alone, so the 320 capture lost the chapter\'s own -0.022em; restored, the 375 pair is byte-identical and the 320 pair moved 1.27 % of pixels."),
    ('su-lecturer', S5 + '22-su-lecturer-sheet.png', 'New',
     "Rebuilt to design p.22 on the page's own numbers, read element by element against a fresh 390 render of this row's frame: page inset 54, NavBar 48 tall at px-4 with the 28 px chevron's ink at x 8 and 'Lecturer' centred at 17/600 on a 21.3 line; the 32/700 title on 35.2 at -0.03em in the px-6 column (x 24, w 342) keeping the page's break 'Tell us about your / teaching'; the four-step bar 4 px under it at y 184.4 with the page's two green segments; then three wells, each 350x54 at 16 px radius on a 16 px pitch (y 233.9 / 329.4 / 424.9 against the page's 233.9 / 329.4 / 424.9), label 13/600 on 19.5 inside its own 4 px inset, 20 px mark at x 36, value 17/400 at x 68, and 'Students in these courses will see you as their lecturer' as the third field's own 13 px hint 6 px under it - one line, where the capture printed two. Continue is 350x52 at y 758 at 17/600 in the foot 34 px off the bottom. Measured at 390 in both themes every box agrees to 1 px and the sampled surfaces are the same colour: well (239,239,240) light, (29,29,31) dark. Aligned against the page's panel the plate differs in 5.99 % of pixels light and 4.36 % dark, every band on a text row - the residual face difference - plus the status bar and home indicator the app does not print. Secondary ink stays the app's --ink-2 where the page prints #86868B, the chapter's accepted colour departure. At 320 the chapter keeps its own reflow and this row's four 320 captures came back byte-identical."),

    ('su-staff', S5 + '23-su-staff-sheet.png', 'New',
     "Rebuilt to design p.23 with the same frame numbers: 'Staff or office' centred at 17/600 over the flush 28 px chevron, the 32/700 title on 35.2 breaking 'Which office are you / with?' as the page does, the bar at y 184.4, and three wells at y 233.9 / 329.4 / 424.9 - Office (Bursary, landmark mark), Staff ID (GSU/ST/0912), Work email (bursary@gsu.edu.ng) - each 350x54 at 16 px radius with a 13/600 label on 19.5 inset 4 px, a 20 px mark at x 36 and a 17/400 value at x 68. 'Send confirmation link' at 17/600 in the foot. At 390 both themes agree to 1 px element by element; the aligned plate diff against the page's panel is 5.35 % light, 3.72 % dark, all of it text rows and the page's own fake chrome. The old note's claim that the wells sat about 10 px low is gone: they are at the page's y. At 320 nothing moved - the four 320 captures are byte-identical to the shipped ones - and the 375 pair, which carries the fix, moved 13.4 % of pixels."),

    ('su-applicant', S5 + '24-su-applicant-sheet.png', 'New',
     "Rebuilt to design p.24: the same chrome, the 32/700 title breaking 'Welcome, future / Gombe student', and under it the Head's own 16/22 subtitle in the 342 px column, which now wraps where the page wraps ('No matric number needed. You\\u2019ll get a limited / account until you\\u2019re admitted.'); the bar at y 236.4, two wells at 285.9 and 381.4 with 'Optional, helps us confirm you' as the second well's 13 px hint, and the indigo notice at the page's exact metrics - 350x83.7 at y 476.9, 14 px padding, 10 px gap, 18 px lock, text 13.5 on 18.5 - so its three lines end on 'No', 'students' and 'feed.' as the Book's do. Aligned against the page's panel: 8.24 % light, 6.56 % dark, all text rows, the highest of the four because this screen carries the most copy. The dark callout was a real defect, not a difference: the app had no dark value for --indigo and printed #5856d6 on black, 3.7:1, an AA failure; it now lifts to the page's #7d7aff (6.1:1) through the chapter's own su-indigo pair, and the sampled note ground reads (15,15,31) on both sides. At 320 the light capture is byte-identical and the dark one moved 1.55 % of pixels, which is that lift."),


    ('su-graduate', S5 + '25-su-graduate-sheet.png', 'New',
     "Rebuilt to design p.25: 'Graduate' at 17/600 over the flush chevron, 'You made it. Stay connected.' at 32/700 breaking after 'Stay' as the page does, the bar at y 184.4, three wells at 233.9 / 329.4 / 424.9 (GSU/17/ECO/0388 with the ID mark, 2021 with the cap, Economics with the book) and the indigo pill under the third at y 498.9 - 11/700 uppercase at 0.025em on a 16.5 line inside 8 px by 2 px, which measures 223.3 x 20.5 against the page's 225.3 x 20.5, the 2 px being face width, not geometry. Continue 350x52 at y 758. Aligned against the page's panel: 5.83 % light, 4.04 % dark, every band a text row. The earlier note's 'wells begin about 10 px lower than the page\\'s' and the 12 px/238 px badge are both superseded by these numbers. At 320 the light captures are byte-identical, the dark pair moved 2.40 % - the same --indigo lift as p.24, which the badge also carries - and the 375 pair moved 15.2 %."),

    ('su-id', S5 + '26-su-id-sheet.png', 'New',
     "Rebuilt to design p.26 on the page's own DOM at 390, not on plate coordinates: no centred header, because the page has none — the 13/600 '2 of 6' count sits at x 338 over a six-segment bar of 53.3 px capsules at y 102, and the back chevron is the frame's 28 px mark flush at x 8. Title 32/700 on 35.2 at −0.03em at x 24 y 130 with the 16/22 sub under it; one 350 × 54 well at y 215.2 whose 20 px ID mark starts at x 36 and whose 17/20 value therefore starts at x 68, the 2 × 22 caret one pixel after the measured ink edge and 1.4 px below the centre, and the page's 22 px CircleCheck at x 332 — both box-identical to the page, and the tick is the page's own green disc, not the 12 px check this screen used to print. 'Looks like Computer Science · 2021 intake' is the frame's tint: rgba(0,135,90,.12) at 14/600 on 21 inside 12 px, 350 × 41 at y 281.2 (the chapter's .su-tint wash is .10, so the exact value got its own class rather than moving a shared one). Continue is 350 × 52 at y 342.2 in the flow, 17/600 — the page's `rounded-full` computes to 3.355e7 px where the app sets 26, which on a 52 px box is the same circle. Below it the page draws a numeric pad as a Page overlay, and the app now draws the same one: ten digit keys at pitch 39, the `- / : ; ( ) ₦ & @ \"` row at pitch 35.8, shift 42 at x 50, delete 42 at x 298, `123` x 3 w 44, space flex-1, return x 295 w 92, all twenty-nine keys pairing with the page box for box and glyph for glyph, on a panel the page composites translucently (221,221,225 light, 32,32,33 dark) with `bg-fill2` modifiers (201,201,206 / 64,64,67) — those four values are flattenings, not departures. Aligned against the page's panel: 6.98 % light, 5.13 % dark at threshold 14, every band a text row or the status bar the app does not print. At 320 the capture is identical to the shipped one apart from 88 pixels inside a 2 × 44 device column: this well autofocuses, and that is the caret's own box caught at a different blink phase — the same 88 pixels appear on rows this pass never edited."),

    ('su-id-format', S5 + '27-su-id-format-sheet.png', 'New',
     "Rebuilt to design p.27 on the same frame numbers: the centred 'Your matric number' at 17/600 on 21.3 over the flush chevron, 'What’s your matric number?' at 32/700 on 35.2 breaking where the page breaks it, the 16/22 sub, and the error well on the page's own metrics — 350 × 54 at 16 px radius with `bg-red/10 ring-2 ring-red` inset (the chapter's old well was 58 px with an outline drawn outside the box, which is why it measured 2 px larger on all four sides), the 13/19.5 red line under it with the 14 px CircleAlert, and the two doors in the page's order. Measured in both themes: label, sub, hint, error and Continue all at dx 0.0 / dy 0.0, the only residual being tracking (the page sets −0.192 px on every node through its root, the app inherits it on some). Aligned against the page's panel: 7.62 % light, 5.73 % dark. At 320 all four captures are byte-identical to the shipped ones — the row is now gated, so the shipped narrow tree is what renders there."),

    ('su-id-exists', S5 + '28-su-id-exists-sheet.png', 'New',
     "Rebuilt to design p.28: centred header, the 32/700 title, the read-only matric well on the frame's 54 px box, and the page's three CTAs — 'Sign in instead' on `bg-accsoft`, 'Reset my password' on `bg-fill`, 'This isn’t me' on nothing — three 350 × 52 pills at pitch 60, y 329.9 / 389.9 / 449.9, all 17/600. **A real paint defect, found by the plate and not by the ruler:** `Btn` set `background` inline for every tone, and an inline style beats a class, so the tint and gray tones came out white (255,255,255) where the page paints (224,240,235) and (239,239,240). Those two tones now leave the property unset and the classes paint; the row's aligned residual fell from 17.02 % to 6.59 % light and from 15.13 % to 4.71 % dark. Aligned: 6.59 % light, 4.71 % dark. At 320 byte-identical to the shipped pair (the row's narrow branch is gated and still uses the shipped ChoiceRow pair)."),

    ('su-details', S5 + '29-su-details-sheet.png', 'New',
     "Rebuilt to design p.29: the '3 of 6' count over three green segments, the 95 px avatar with its 40 px green add button, and four wells on the frame's own field box — Full name, Display handle, the 13 px 'gsuconnect.com/ibro_m' line, then the two pickers, whose wells are `bg-fill px-4 gap-3 text-[17px]` with the frame's 18 px up/down pair. Department opens 31 and Level opens 32 as real doors, and the choice comes back to this screen. In both themes label, sub, hint, error and Continue measure dx 0.0 dy 0.0 against the page's DOM; aligned against the page's panel the residual is 3.86 % light and 2.63 % dark, the lowest of the nine, which is what a screen with little copy looks like once the boxes agree. At 320 all four captures are byte-identical: the narrow tree, with its 62 px avatar and 46 px wells, is gated and unchanged."),

    ('su-photo-sheet', S5 + '30-su-photo-sheet-sheet.png', 'New',
     "Rebuilt to design p.30 on the page's overlay geometry: the sheet is `inset-x-[8px] bottom-[8px] rounded-[40px]` — x 8 y 476, 374 × 360, radius 40 — with the 38 × 5 grabber at x 176 and a 50 px title row, over the dimmed ghost list. Inside, the rows are the frame's `Rows`: one 342 × 166 card at x 24 y 543 with 22 px corners, 52 px rows on their own border-t hairlines, 30 px tiles at x 40 with 7.36 px corners and 18 px marks, row text 17/400 on 25.5 at x 82, sub 13/19.5, and the chevron 18 px at x 336 pulled 4 px out in `--l3`. The four titles, the three tiles and the chevrons pair with the page at dx 0.0 dy 0.0. Two things this pass fixed by looking at pixels rather than boxes: the sheet's scrim was an opaque near-black and hid the six ghost rows the page keeps legible behind it, and the initials tile carried the letters 'IM' at 12 px where the page draws lucide `case-upper` — the path is now the one in node_modules/lucide-react v0.546.0, which the frame imports, and the mark pairs as an 18 × 18 svg at x 46 y 669.5. Aligned: 3.52 % light, 7.06 % dark; the dark residual is twelve bands that are each exactly one ghost bar's box, i.e. the 200 px sheen inside the dimmed rows behind the sheet — the bars themselves share the page's x 78, widths 194.7 and 146, height 12 and lines y 125 / 145 / 187 / 207 in the DOM dumps, and the sheet, which is the screen's subject, pairs box for box. At 320 byte-identical to the shipped pair."),

    ('su-dept-list', S5 + '31-su-dept-list-sheet.png', 'New',
     "Rebuilt to design p.31, which is not a form screen: the page's `S()` puts the search well at x 16, 358 × 38, radius 12, 16 px type — 8 px wider than the page's own 20 px column — under a Cancel that is the frame's text button rather than a chevron, then full-bleed `Lbl` heads (x 0, 390 × 45.5, 13/600 uppercase at 0.05em) over 52 px rows at x 32 w 326 with the page's 20 px check. All of that now measures the page's box in both themes. Aligned: 7.53 % light. Difference, stated: the list is the app's own live register, not the page's fixture — `MainShell.tsx` hands the flow 7 departments where the page prints 38, so the first screenful is the app's own faculty names and the ticked Computer Science sits under a different head. That is a data difference and nothing was rounded to the page's number. It is also why the dark plate's aligned residual is 23.62 %: the page's rows card runs to y 653 because its three groups hold 38 names, and the app's ends where its own seventh row ends, so everything below is the black page. At 320 byte-identical to the shipped pair."),

    ('su-level-list', S5 + '32-su-level-list-sheet.png', 'New',
     "Rebuilt to design p.32, the tall variant of the same overlay: the sheet at h 600, its card at x 24 y 299, 342 × 468, r 22, and the page's nine rows on the frame's hairlines. Before this pass the row texts sat 30.8 to 38.3 px above the page's, because the app centred its sheet and the page pins it; the nine texts now measure dy 0.0. Aligned: 4.08 % light, 4.16 % dark. At 320 byte-identical to the shipped pair, where the sheet takes the full width as the shipped narrow tree draws it."),

    ('su-handle-taken', S5 + '33-su-handle-taken-sheet.png', 'New',
     "Rebuilt to design p.33 on the frame's numbers: centred 'Your details' header, the 32/700 'Pick your @handle', the 13/600 'Handle' label inset 4 px, the error well on the page's `bg-red/10 ring-2 ring-red` at 54 px, the 13/19.5 red line with its 14 px mark, then 'Or try this' over a second well and the three suggestion chips at 14/600 on a 34 px box with an 8 px gap, the selected one the page's #0B0F0D in the light and white-on-black in the dark. This pass replaced the text '@' that stood in the well's icon slot with the page's lucide `at-sign` drawn as a 20 px mark at x 36, the way `Field` renders its own icon. Difference, stated: the chip pitch is 104.7 px against the page's 108.8 — the same 14/600 type in a 34 px box, 4.1 px narrower per chip, which is the two faces' own widths rather than a geometry error, and it is the reason the row's aligned residual (7.58 % light, 5.19 % dark) sits with the other text-heavy rows. At 320 byte-identical to the shipped pair."),

    ('su-email', S5 + '34-su-email-sheet.png', 'New',
     "Rebuilt to design p.34 on the frame's shared chrome: the '4 of 6' count over four green segments, the 32/700 title breaking after 'recovery', the 16/22 sub on two lines, one 54 px well holding ibrahim.musa@gmail.com under the inset 2 px ring with the 20 px envelope at x 36 and the value at x 68, and the note card as the page draws it — the filled green shield, not an outline, at 18 px over 14/19.25 text. In both themes the label, sub, hint, error and Continue measure dx 0.0 dy 0.0; the old note's 'Continue sits about 26 px lower than the page's' is gone, and so is the −8 px the whole block carried in the first pass-5 build. Aligned: 7.28 % light, 5.71 % dark. At 320 the two captures differ from the shipped ones only by the caret's 88 pixels (this well autofocuses); the narrow tree itself is gated and unchanged."),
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

    # ---- chapter 02's tail: three pages that had no screen at all (round 39) ----

    ('su-failed', S5 + '532-su-failed-sheet.png', 'New',
     "Sign-up the network ate, built to design p.532, and the door draws the real screen: `?signup=su-failed` mounts "
     "`src/components/auth/SuFailedScreen.tsx`, the component `AuthScreen` shows when a sign-up POST dies, not a copy of it. "
     "The page is the frame's 54 px band over a 48 px nav, the amber hero tile, 'We couldn\u2019t send your sign-up' at 26/700 on 32.5, "
     "the saved-answers line at 16/22, then the foot's two rows at y 696 and y 758. 'Try again' is words only \u2014 the first build carried a "
     "`RefreshCw` glyph the frame does not print, and it is gone. 'Finish later' is plain in `--brand-fill` (rgb(0,135,90) light, rgb(43,214,140) "
     "dark), which is the ink the frame's foot links are printed in; the earlier plate took `--brand-text` and read grey. The promise the row makes "
     "is kept in data: localStorage `gsu_signup_survive_v1`, 30-day TTL, holding name, ID, department, level, email, phone, account type and what the "
     "account still needs \u2014 never the password, the confirmation code, the ID photo or the Turnstile token, and a record that names one of those four is "
     "deleted on read rather than trusted. Welcome's resume card reads it, at `mode === 'welcome'` only. 'Try again' resends only while the password is still "
     "in memory; otherwise it goes back to step 2, focuses `#password` and says why. A server rejection stays on the error line \u2014 only a dropped connection "
     "or a timeout reaches this page, which is the whole reason the page exists. At 320 the tile drops 104 to 92 to 76 and the head 26 to 24, because the Book "
     "has no 320 row here: those steps are the app's. Residual against the frame's own panel: 5.45 / 3.98 % at 375, 5.23 / 3.91 % at 390 (light / dark), and it is "
     "the status bar, the home indicator and the text rows' face difference. In dark the tile keeps its amber, the page is black, and the plain row prints the darker green."),

    ('terms-new', S5 + '535-terms-new-sheet.png', 'New',
     "New terms to accept, built to design p.535, and mounted where it is actually met: this is the policy gate \u2014 `MainShell` holds an approved account here until it "
     "accepts the version, and the door renders the same `TermsNewScreen`. 26/700 head, the 'Here\u2019s what\u2019s different. It takes 30 seconds.' lead, then the change cards "
     "at the frame's metrics: `rounded-[20px] bg-card p-3.5` (they were 22), a 36 px tile at `rounded-[11px]` in `bg-accsoft` (the tint was 12) holding a 19 px glyph, the title "
     "15.5/600 and the body 13.5. The cards are content, not copy: `app_settings` key `policy_change_summary` holds `{current, versions:{v:{lead, changes:[{icon,title,body}]}}}`, "
     "read by `src/lib/policySummary.ts` \u2014 cached, never throwing \u2014 and the Book's own two cards are the fallback, so a version with no row shows this plate rather than an empty "
     "gate. The frame draws a Venetian mask on card 1; the app's curated icon set carries no mask glyph, so `Ghost` stands in, and that substitution is recorded here as well as in the file. "
     "One button replaces the two checkboxes the gate used to carry, because p.535 draws one: accepting calls `accept_current_policy`, which still records both consent events for the version "
     "(`age_confirmation` and `terms_privacy`) server-side, and what the boxes used to assert is now printed on the page as the cards and the button's own words \u2014 `tests/policy-reacceptance.test.mjs` "
     "guards the new copy and asserts `type=\"checkbox\"` is absent. 'Read the full terms' opens the real `#sheet-terms` overlay (product-invariants rule 5: the sheets are overlays, never shell history "
     "entries), so the row has one legal link and not two \u2014 the frame's foot is 'I accept' and 'Read the full terms'. 'Not now' appears only where a sign-out handler exists, which is why the plate "
     "carries the design's two rows while the live gate offers three. Residual: 9.24 / 16.23 % at 375, 8.00 / 8.87 % at 390 \u2014 the 375 dark number is the width penalty (the frame is authored at 390), "
     "the rest is the status bar, the fold, and the type face difference."),

    ('recovery-later', S5 + '536-recovery-later-sheet.png', 'New',
     "Recovery email by code, built to design p.536, in Settings \u203a Account and behind the door `?signup=recovery-later` \u2014 one component, `RecoveryLaterScreen`, in two layouts (the frame's "
     "full-bleed page for the door, the app's own flow inside Settings). This row is where the round's honesty clause lives. The first cut of this plate matched the design because the capture pretended: "
     "a `capture`-gated caret span after the address, a `capture`-gated grey block standing in for the keyboard, a `capture`-gated pinned 318 px lift, and a `capture`-gated **hiding of a password field the "
     "app really rendered**. All four are deleted, and the password field with them: the frame's page has one input, and no migration verifies a typed current password server-side, so the field was collecting a "
     "secret nothing could check \u2014 the shipped proof of 'it\u2019s me' is a session with a fresh `amr`, answered `reauth_required` and handled by `RequireAuthModal`. What is left is app behaviour: the field's accent "
     "border and the sheet reserve both come from real focus (the harness clicks it, and the capture prints `{active: 'INPUT[Recovery email address]', cta: {x:20, y:462, w:335, h:52}}`), the page's live area is cut to "
     "the space above the sheet and the CTA is sticky inside it with the frame's own 30 px clearance \u2014 which is how 'Send code' gets to the design's y 462, and also the only way it stays tappable on iOS, where the "
     "layout viewport does not shrink. Nothing paints a keyboard: the frame's `bg-fill/70` block stays the frame's fiction, so the app leaves that band empty and the residual is reported in two numbers instead of one "
     "faked one \u2014 whole plate 7.16 / 41.00 % (375) and 6.71 / 40.31 % (390) light / dark, but counting only the rows the app draws (css y 54\u2013544) 9.04 / 8.83 and 8.09 / 7.48, the dark figure being one band of "
     "rgb(20,20,22) over black and nothing else. Below the narrow door a 320 \u00d7 640 screen has ~340 px of live area for a ~470 px form, so the estimate is not taken there and the 320 plate is the keyboard-down state with "
     "the button at its resting y 758; the Book has no 320 row for this page, and the centred nav title is dropped below 360 because 'Account' and 'Recovery email' collide at that width. Beyond the plate the screen carries "
     "the row's own states: six 58 px boxes with auto-advance, paste and backspace (and a shake that was inert until `su-zip` joined the stylesheet's scope list), the 15-minute countdown, expired \u2192 'Send again', confirmed "
     "\u2192 the green check row and the 'Recovery email set' toast. Codes are staged by `src/lib/recoveryCode.ts` behind `VITE_RECOVERY_CODE` (`off` | `staging` | `edge`; off in production, so the link-based flow ships unchanged), "
     "and `20261350_recovery_email_codes.sql` adds the digest-only RPCs the edge function calls \u2014 written, chain-replayed in the test suite, and applied nowhere, because this branch has no staging project."),
]

S3 = '/comparison/design-vs-app/setup/app/'

# Chapter 03 replaces the chapter-01 guesses for 57–68 with the real build.
CURATED += [
    ('setup-courses', S3 + '57-setup-courses-sheet.png', 'New',
     "Built to design p.57: the four-step bar with no back chevron (the design draws none), the plain course list — hairlines only, as the design lays it out in light — the read-only 'Computer Science · 200L' row with Lock and Wrong? (opens the real profile editor), six pre-ticked CSC/MTH/STA/GST/PHY rows from our own register and an Add-a-course-code row, then the four Hostel chips and a pinned Continue. Codes are saved through updateOwnStudyProfile into profiles.study_courses — the Study Library's own field, max 8, upper-cased. Open: we hold a register for Computer Science only; another department starts empty and says so instead of guessing. Motion (round 42): the flow-step recipe — the step enters x +24 % → 0 over 280 ms EASE.standard while the step bar's fill tweens 320 ms, and back is the mirror; the hostel chips compress 0.94 → 1 on the Snappy spring with a 140 ms accent cross-fade; Skip leaves by fade-through (200 ms). Residuals, measured against both frames this round: the frame's tick discs are 22 px where ours are 20 (h-5 w-5), the frame fits six course rows where our register gives five, and the frame's dark revision wraps every row in its own rounded card while ours keeps the hairline in both themes."),
    ('setup-interests', S3 + '58-setup-interests-sheet.png', 'New',
     "Built to design p.58: twelve bubbles in the design's order in a 3-column grid, three needed to continue, the count in the foot. The bubbles draw the design's own emoji from the Noto pack (3,750 SVGs, SIL OFL 1.1, pinned 3f09871) through `components/ui/NotoEmoji` — the earlier line-icon deviation is gone; the interface-emoji guardrail still holds because only bubbles the student taps render bitmap art. The picker the same component feeds lists the 3,722 keys the pack can actually draw: flag glyphs are left out rather than shown as empty tiles, and a flag already stored on a reaction keeps its text glyph. Saved on this phone only: there is no interests column, and nothing ranks For You by them yet. Motion (round 42): flow-step in and out, and each tile presses to 0.97 on the 371 ms tap spring while its fill, label and ring cross-fade over 140 ms. Residuals, measured this round: the frame's tiles are 100 px tall on a 20 px corner, ours are h-20 (80 px) on rounded-2xl (16 px) — the 2 px selection ring brings the painted band to 84 — and a selected tile in the app recolours its label to brand-ink, where the frame leaves the label ink in light and white in dark. Twelve interests, three columns and four rows in both."),
    ('setup-follow', S3 + '59-setup-follow-sheet.png', 'New',
     "Built to design p.59: the approved directory with the avatar (a photo when the profile has one, initials only when it has none), the name, the Student/Staff role chip, the department · level line, the student's own department first, Connect toggling instantly to Connected, and '3 of 5 · Social Butterfly badge' in the foot. Deferred: there is no follow graph in the schema, so a connection is stored on this phone (gsu:feed-setup) and the other student is not written to. A connections table with two-sided RLS is the work, and it is not in this chapter. Motion (round 42): flow-step; a Connect press tints the row (a list row never scales) and the chip swaps to Connected on the 140 ms accent cross-fade. The row's progress-ring has no element to run on — the reward line is text — recorded in setup/README.md."),
    ('setup-notifs', S3 + '60-setup-notifs-sheet.png', 'New',
     "Built to design p.60: the orange hero with the design's vibrating bell, the value line (chats instant, 3 a day at most), three preview notifications at 7:30 / 1:00 / 8:00, Turn on notifications and Not now. Turn on opens 62 only after this screen, which is the design's whole point. No switch. Motion (round 42): flow-step, with the step bar's fill; Turn on notifications pushes 62 in from the right over 340 ms EASE.ios, the outgoing page to −30 % under a 0.12 dim. The system panel itself never animates."),
    ('setup-done', S3 + '61-setup-done-sheet.png', 'New',
     "Built to design p.61: the gold hero with the design's confetti mark (our own DsConfetti — lucide 0.546 has no Confetti or PartyPopper export), Social Butterfly with a NEW pill, and one button, Open my feed, landing on For You; the design has no permissions button, so neither does the screen. Stated, because it is a fixture: the subtitle prints the design's line verbatim — 'We found 240 posts, 18 moments and 3 notices for you' (`FillMyFeed.tsx:847`) — those are the frame's numbers, not this account's counts. An earlier note here said the screen shows the flow's real counts; that is no longer true of the build and was corrected in round 42. Motion (round 42): arrives by push (340 ms, dim 0.12); the gold mark draws once with the stamp — scale 1.35 → 1 over 280 ms, measured back to the resting style byte for byte; Open my feed leaves by fade-through. The 24 px edge-swipe back has no browser gesture to bind."),
    ('perm-push', S3 + '62-perm-push-sheet.png', 'Rebuild',
     "Built to design p.62: the 288 px alert, the design's title and body, Don't Allow and a bold Allow over a dimmed hero. Allow is real: pushEnable() asks the browser, registers the device and mints the token; a refusal goes to 67 and never blocks the flow. The app's old 'Stay in the loop' sheet still exists for the rest of the app. Motion (round 42): arrives by push (x 100 % → 0, 340 ms EASE.ios, outgoing −30 % + dim 0.12); the refusal's route to 67 arrives by system-takeover (opacity only, 240 ms) and leaves by fade-out, 180 ms."),
    ('perm-camera', S3 + '63-perm-camera-sheet.png', 'New',
     "Built to design p.63: the blue hero and the camera alert. Allow calls getUserMedia and stops the track straight away; a refusal goes to 68 with the way to carry on. Motion (round 42): camera-up — the sheet-large rises on the smooth spring over the chapter's 480 ms tier cap and dismisses on the row's own 260 ms EASE.exit; a denial lands on 68 and shakes that card once (+/-6 px, 320 ms). There is no viewfinder and no shutter in the web flow, so those two halves are recorded as unwired."),
    ('perm-photos', S3 + '64-perm-photos-sheet.png', 'New',
     "Built to design p.64 with the indigo hero. Stated plainly in the alert's behaviour: the web has no photo-library permission, so Allow goes on to the feed and the file picker asks for itself when a photo is chosen. Motion (round 42): arrives by push; the alert stays dead, as the system panel must. The sheet the row also names is the gallery picker, which is not built."),
    ('perm-location', S3 + '65-perm-location-sheet.png', 'New',
     "Built to design p.65: the red hero, 'Allow While Using' calling geolocation.getCurrentPosition — the same read class check-in uses — and 'Never shared with other students' as the design words it. Motion (round 42): arrives by push, exits by the mirrored push on the back chevron."),
    ('add-to-home', S3 + '66-add-to-home-sheet.png', 'New',
     "Built to design p.66: our cap mark in the green tile, three numbered steps, the iPhone · Safari / Android · Chrome segment pre-selected from the user agent, Done and Don't show again — and one sheet at a time: the push pre-prompt now stands down while the fill-my-feed flow owns the screen, so this state is the install sheet alone, as the design draws it. Open: the app's existing install gate (PwaInstallGate) still owns the automatic prompt; this screen is the Settings door and the flow's last step. Motion (round 42): system-takeover — opacity 0 → 1 in 240 ms, no slide, no illustration loop, as the row prints; Done and Don't show again leave by fade-out (180 ms) and both press at 0.97 on the tap spring."),
    ('perm-push-off', S3 + '67-perm-push-off-sheet.png', 'Extend',
     "Built to design p.67: the gold banner, 'Notifications are off', what is missed, Open Settings (the real nativeSettingsOpener) and Maybe later, with the exact path 'Settings › GSU Connect › Notifications › Allow Notifications' written underneath. Built with no back chevron and no go-to-feed button, over the real tab bar the design draws under it (Home active). Deviation, stated: the design also draws this as a small banner on Home, and the Home rebuild (69) does put one there; the design's Chats badge is absent because the fixture has no unread chats. Motion (round 42): system-takeover in, fade-out out; the gold banner is the chapter's toast — it arrives y +40 → 0 with scale .96 → 1 on the Snappy spring, and Maybe later clears it with the 180 ms out before the screen fades."),
    ('perm-denied-set', S3 + '68-perm-denied-set-sheet.png', 'New',
     "Built to design p.68, with one stated deviation: the design draws the composite of all three refusals, so each refusal is its own screen here — three captures, ?setup=denied&kind=mic|photos|location (mic in this sheet, photos and location in 68-refused-photos-*.png and 68-refused-location-*.png) — and it prints only the permission that was actually refused — microphone red, photos blue or location orange — because a state sheet is a design reference and an app screen shows the one real state. Each card says what stops working, with Open Settings and the way to carry on without it (Type a message instead, Use the camera, Type a code); the two actions wrap instead of clipping at 320. Nothing is lost by refusing, and the foot says so. Motion (round 42): system-takeover in (opacity only, 240 ms), fade-out out, press on both buttons; the card whose permission was just refused shakes once over 320 ms and leaves no residue — byte-identical to the plate 900 ms after arrival."),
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
    ('home-newposts', None, 'New',
     "Not built. The design's 'New posts' pill at the top of the feed — appears while you are reading, tap to jump — has no equivalent: the feed refetches on pull only, and nothing counts posts that arrived while you scrolled. It is a small piece of work (a cursor and a counter), not a redesign."),
    ('home-reactions', S4 + '76-reactions-sheet.png', 'Extend',
     "Shot to design p.76 at both widths and both themes: reactions are real rows — tapping one writes a reaction and the count moves. The named card carries six (👍 ❤️ 😂 😮 🙏 🔥), the anonymous card the design's own three (🔥 😂 💀), and the strip sits under the card as the design places it. Difference, stated plainly: the design puts five reactions behind a long-press picker that slides under the thumb; the app shows its reactions inline on the card and has no long-press picker, so the gesture the row is drawn for does not exist. Open: no picker, and the reaction sets differ (six named, three anonymous)."),
    ('share-sheet', S4 + '79-share-sheet.png', 'Extend',
     "Shot to design p.79: 'Share' opens on the post's title line, the four recent classmates as real targets (2E, SF, IS, FA), then Copy link, Mark for resharing, Save on this device and More…. Difference, stated: the design draws WhatsApp and WhatsApp Status as their own branded rows; the app hands those to the phone's own sheet under 'More…' and does not draw a branded image card. Open: no WhatsApp Status card of the app's own."),
    ('report-reasons', S4 + '80-report-sheet.png', 'Extend',
     "Shot to design p.80: the private report sheet — 'Reports are private. Admins review them and may contact you.' over the six reasons (Harassment or bullying, Hate or discrimination, Impersonation, Spam or scam, Misinformation about notices, Something else) with a chevron per row, and the follow-up step that names the chosen reason and asks for confirmation before Send report. Difference, stated: the design routes reports to peer moderators first; the app sends them to the moderation queue the schema actually has. Difference kept: no peer-moderator routing — reports land in the moderation queue the schema has, and the sheet's own subtitle says so ('Admins review them and may contact you'), which is the sentence the design does not have. Rows 81 and 82 are built, so the self-harm branch and the submitted sheet are behind this screen now."),
    ('report-done', S4 + '82-done-sheet.png', 'New',
     "Built to design p.82 at both widths and both themes, and it replaces the app's own 'Report sent. A moderator will look at it.' toast rather than stacking on it: the sheet opens only once `report_confession` resolves, and the reported post's menu row behind it becomes a disabled 'Reported'. Drawn as the frame has it — no grabber and no title bar (the design sets `grabber={false}`, so this sheet is `bare` where p.81's help card is `chromeless`), a 72 px soft-green shield with a 38 px mark, the 24 px heading on one line, one sentence, then the design's own button metrics: 52 px tall, 17 px labels, 20 px icons at a 2.4 stroke, Mute grey with a black label, Block grey with a red one, Done filled green. The frame is deliberately shot on Yusuf Adamu's poll post rather than the post this row's flow starts on, so a name hardcoded in the markup could not pass the step. Both follow-ups are real and were checked against the local double as ground truth: Mute writes the same device store the menu row uses and takes BOTH of Ibrahim Sani's posts out of the feed, flipping its own label to Unmute, which brings them back; Block opens p.83's card ('Block Yusuf Adamu?') and writes `profiles.blocked_users`, which survives a reload with p2 still gone. Building it also caught a live bug in row 78's Mute: the memo that filters the feed read the mute store through `isAuthorMuted()` but never depended on it, so the label flipped, the toast fired, and both posts stayed on screen until some unrelated dep changed — the dependency is in this row and the harness step fails if the feed keeps a muted author's post. Differences, stated: the design writes 'Mute Amina' and 'Block Amina' — the persona's own name, which is a quirk of the mock frame — and the app prints the reported post's author, the convention p.78 and p.83 already chose. The design's sheet is 470 px on a 390-wide canvas; the app's is content-driven and measures 456 px at 375, and its paragraph breaks to three lines at 375 where the design's wider canvas fits two. Open, and it is the copy that is open: 'Student moderators will review this within 24 hours' — there is no student-moderator role in the app (roles are student, class rep, lecturer, dept admin, faculty admin), reports go to the admin queue, and nothing enforces a 24-hour window — and 'You'll get an update in Notifications', which will not happen, because no code path writes a row to `notifications` when a report is resolved and the app only reads that table. Both sentences are left exactly as the design draws them, and both are promises the app does not yet keep."),
    ('home-offline', None, 'New',
     "Not built. The design's offline strip — 'You are offline, showing what we have' — has no equivalent in the feed; the harness captured the loading skeleton with the network cut, which is what a student would actually see. The app knows about online state elsewhere (the check-in and chat screens), so this is a strip and a cache read, not new plumbing."),
    ('post-multi', None, 'New',
     "Not built. A post carries one mediaUrl, so there is no carousel, no page dots and no '1 / 3' counter. The design's multi-image card is a schema and a component away, and neither was in this chapter's budget."),
    ('post-video', None, 'New',
     "Not built. The feed renders images only — there is no <video> in ConfessionsView — so the design's video card with its play button and duration is not there. Moments play video; the feed does not."),
    ('post-voice-text', None, 'New',
     "Not built. No voice note in a post, no transcript line under it. Chats record voice; the feed does not carry it."),
    ('post-cards', None, 'New',
     "Not built as drawn. This row's note was written before the panel was captured, and it described the ordinary post card's frame — the author row, the body, the reaction row. That is not what p.89 draws. Captured from the atlas and measured: a stack of five compact tiles in For You, one per job the feed has to do — an event with a \u2018Going\u2019 pill, an official notice with \u2018Read\u2019, a sponsored deal with \u2018Get\u2019, a market listing with \u2018View\u2019, a class file with \u2018Open\u2019 — then the reshared card as the sixth. Geometry, in CSS px at the design's 390: a 52 \u00d7 52 icon tile per card at x 38, white card on a hairline of rgb(226,226,227), cards pitched 88 apart so the card body is 76 tall, one pill 32 tall and 65\u201372 wide sitting flush right, title about 22 bold, meta about 15, tile fills the iOS system set \u2014 rgb(255,45,85), rgb(245,163,0), rgb(255,149,0), rgb(52,199,89), rgb(0,122,255) \u2014 and every pill the same field rgb(224,240,235) with rgb(0,135,90) type. What the app has today: the event card exists, but as a date-tile RSVP inside Today, not a For You tile, and its button is an RSVP, not a door; the notice card exists, but in Home's Campus tab, reading \u2018Read notice\u2019 and opening NoticeDetailScreen \u2014 the only one of the five destinations that is built; the shared card is row 94. Deal, market and file cards are not in the feed in any form, and the app has no deal, listing or book type, no table for them, and no occurrence of the word \u2018Sponsored\u2019 in src/. So the row is not a styling job: it needs three data domains, the four screens the design points the buttons at (event detail p.435, deal detail p.626, market listing p.401, book detail p.365), and the tile component, and it is a pass of its own rather than a proof pass. Kept as \u2018New\u2019 with the placeholder here until it is built, so the PDF does not imply a row that was verified."),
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
    ('post-states', '/comparison/design-vs-app/post/sheet/101-post-pinned.png', 'Extend',
     "Post · pinned, comments off and edited: the design draws all three states on one plate; the one-state-per-screen rule splits them into three captures. This entry is the pinned state — back chevron and title 'Post', a 'Pinned to your profile' label with a pin icon at the top, then the author row (avatar, name, 'Computer Science · 5h'), the post text, the photo, and the engagement bar (212 / 34 / 6). Built to design p.101 at 375 and 320, light and dark, behind the confessions switch. The pinned label uses the design's pin icon at 14px. The two other states — comments-off and edited — are separate sheets in EXTRA_SHEETS. Door ?post=<id>&ch05=post-pinned."),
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
    'reshare-sheet': 'Chapter 04 · 92 — the reshare sheet the design draws, at both widths and both themes, with its count and both toasts measured against the local double.',
    'reshare-quote': 'Chapter 04 · 93 — the composer with the original inside it, at both widths and both themes, with the controls a quote cannot honour removed.',
    'post-reshared': 'Chapter 04 · 94 — the reshared card: who shared it on top, the original inside it, and the gone case reading Post unavailable.',
    'post-multi': 'Chapter 04 · 86 — the strip of three photos: the count pill, the dots, the next photo peeking, and the viewer opened at the photo you tapped.',
    'post-own-menu': 'Chapter 04 · 97 — the menu on a post you wrote, with the four owner rows the design asks for, at both widths and both themes.',
    'post-delete-confirm': 'Chapter 04 · 98 — the owner\'s delete as the design draws it: the promise, Archive instead beside Delete, and Cancel.',
    'block-confirm': 'Chapter 04 · 83 — the block card as the design draws it, and the two posts of one author leaving the feed behind it.',
    'post-recently-deleted': 'Chapter 04 · 99 — Settings › Recently deleted: the 30-day countdown and the Restore that puts the post back.',
    'report-done': 'Chapter 04 · 82 — the sheet that closes a report, with the two follow-ups the design offers on the same person.',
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

# Chapter 04, one entry per row, added last so there is no stale duplicate
# anywhere above: an earlier chapter's guess for the same row would otherwise
# be the text the dict keeps.
CURATED += [
    ('post-menu', '/comparison/design-vs-app/home/app/78-menu-sheet.png', 'Extend',
     "Shot to design p.78 at both widths and both themes, with Mute in it: Open full post, Share post, Copy link, Mute this person, Not interested, Report post. Mute writes a device-level mute (lib/postMute) that takes that person's posts out of the discovery feed and flips the row to Unmute on the next open — that second half only became true when row 82 was built: the feed's memo read the mute store without depending on it, so a mute updated the menu and the toast and left the posts on screen. Difference kept: the row says 'Mute this person' rather than the design's 'Mute <name>' when the sheet is opened from a Whisper, whose author is not named; on a named post it prints the name. Row 83's Block sits under it, so the menu is the design's six rows."),
]

CURATED += [
    ('home-refresh', '/comparison/design-vs-app/home/app/74-refresh-sheet.png', 'Rebuild',
     "Built to design p.74: the pull row is mounted inside the feed under the tab row, in the flow, so it pushes the moments and the feed down and covers neither. A small green GSU mark sits beside one line of copy that follows the state — 'Pull to update' below the threshold, 'Release to update' at it, 'Updating the gist…' while the reads are out — with the mark turning during the read. No glass pill, no chevron. Difference, stated: the frame is the armed moment of a real mid-gesture pull (the driver holds the touch), and the design's own frame catches the refreshing moment; both states exist and the words match the design at the state they show. Shot at 375 and 320, light and dark."),
    ('home-like-burst', '/comparison/design-vs-app/home/app/77-burst-sheet.png', 'Extend',
     "Built to design p.77 and now shot mid-flight: the heart lands and seven particles — three like-pink, two brand-green, two gold — fly out on a ring, at 375 and 320, light and dark. The gesture bug is fixed at its cause: the photo carried an onClick that opened the viewer, so the first tap navigated away and the second never reached the double-tap hook. A lone tap now waits out the 320 ms window and opens the viewer only if no second tap arrives, so one tap opens the photo and two taps like it, on both photo surfaces. The particles are Web Animations, so the stylesheet budget does not move, and prefers-reduced-motion still drops them. Difference, stated: these four frames are shot with motion allowed, because the burst is the row; the rest of the atlas is shot with reduced motion on."),
]

CURATED += [
    ('report-selfharm', '/comparison/design-vs-app/home/app/81-selfharm-sheet.png', 'New',
     "Built to design p.81 at both widths and both themes: choosing Self-harm or suicide in the report sheet does not go on to the details step. The sheet drops its chrome and puts the card first — the hand-and-heart mark in its red disc, 'You're not alone', the sentence about someone who may hurt themselves, the green 'Get help now' with the lifebuoy inside it, the grey 'Call campus counselling' with the handset, and 'Continue with the report' left behind as plain green text. Two things this capture fixed rather than recorded. The sheet used to retitle itself 'Get help now' with a subtitle, 'Talk to someone first. The report can wait.', which the design does not draw at all: the frame's heading is the card's own 'You're not alone', and a sheet header on top of it was the app writing its own screen name into someone else's card. So the help step is drawn chromeless — grabber, then the card — and the heading stays as the dialog's accessible name. The button also had no lifebuoy and a green-on-green label; it is now the fill token with the design's white label, the pair the theme rule allows in both themes. Differences, stated: the design's back-step says 'Continue with the report' and nothing more; the earlier app copy opened with 'Anything else?', which was a leftover of the details step and is gone. Open, and it matters: CAMPUS_COUNSELLING_LINE in src/lib/constants is the PLACEHOLDER 08000000000 — no such line exists and nobody answers it. The row is built and captured because the design draws it, and the number must be replaced with the published counselling line before launch. The atlas names the hours (Mon–Fri, 8 AM – 6 PM) but p.81 draws no hours on the card, so they are not on it either; 'Get help now' still goes to the support mailbox because the atlas's own Get help screen (its note calls it 222) is not in this chapter and no such screen is built."),
]

# Rows 97 and 98, and the archived-post row that row 97 changed: written last so
# these are the notes the dict keeps.
CURATED += [
    ('post-own-menu', S4 + '97-own-menu-sheet.png', 'Extend',
     "Shot to design p.97 at both widths and both themes, on a post the signed-in student wrote: Open post & comments, Share post, Copy link, Edit post, Archive post, Turn off comments, Pin to profile, Delete post. Report, Mute and Not interested leave, because those are things you do to someone else's post. All four owner rows the design draws are now built and each writes its own column on the row, then the sheet re-reads it — so a menu reopened after Archive says Unarchive post, and a card whose comments are closed carries a 'comments off' line, only if the server agreed. What made this row possible is ownership: a confession exposes no author id to a reader, so the menu asks `my_confessions`, and the double now derives `author_id` on insert the way the database does. Differences, stated: the design's sheet is five rows and ours is eight, because the app keeps Share and Copy link on your own post, and ours closes on the backdrop or the cross instead of a Cancel row; Edit is offered only inside the 24 hours the design gives it, and the edit screen itself is row 128. Pin leads the profile's Posts list until that pinned slot exists, which is row 101. Two things the pass had to correct: the live `confessions_status_check` admits only pending, approved and rejected, so the migration's guard refuses every status write from an author instead of permitting a move to `deleted` that the database would reject anyway — a delete stamps `deleted_at` and never touches `status` (row 98); and the guard is mirrored in the local double, which now also refuses an author write to somebody else's row, so these flags are proven against the same rule the migration states. Open: the flags travel on `my_confessions` only, so a stranger's copy of the card shows no pin or lock line — that is row 101 — and migration 20261343, which adds the three columns, has not been applied to any environment."),
    ('post-delete-confirm', S4 + '98-delete-confirm-sheet.png', 'Extend',
     "Shot to design p.98 at both widths and both themes, and now shot as the design draws it rather than as the app used to insist. Delete post in the owner's menu swaps that row for the inline confirm — 'Delete this post?' / 'It will be removed for everyone. You can restore it from Recently deleted for 30 days.' with 'Archive instead' beside the red Delete and Cancel underneath — and the promise on the screen is now literally true: the delete is soft. 20261343 stamps `deleted_at` on the row (it cannot use `status`, whose live CHECK admits only pending, approved and rejected) and adds `and c.deleted_at is null` ahead of every branch of `can_read_confession()`, which is what the read policy runs, so the post leaves the feed, the profile, My posts and every reader's list the moment the write lands — including its author's own feed, which is a feed too. `deleted_by` records who did it and is written by the trigger from auth.uid(), so a client cannot name somebody else in it. Comments and likes are untouched, which is what makes p.99's 'Restore puts them back with their comments and likes' true instead of a redraw. Differences, stated: the design's confirm is a centered alert over the feed and ours sits inside the menu that opened it, because that is where the student already was; and the atlas note says Delete goes 'back to profile', which is how its tap map describes reaching Recently deleted — moving someone to their own profile because they deleted something is not a thing this app does, so the destination is named in the toast instead ('Moved to Recently deleted') and the student stays where they were. Archive really is offered as the gentler choice rather than as a row one tap above, which is what the previous capture showed and what the design does not. At 320 the sheet is taller than the screen, so the frame is shot scrolled to the confirm. Cancel returns to the menu with the row unchanged. Verified against the local double, not a real project: after Delete the row is gone from the public read, is still in `my_confessions()` with its stamp, and Reload does not bring it back into the feed; after Restore it is."),
    ('block-confirm', S4 + '83-block-sheet.png', 'New',
     "Built to design p.83 at both widths and both themes, reached the way the design reaches it: Block in the menu on someone else's post (p.78) opens a card over the feed instead of going on to a reason. The card is the design's own shape — 290 px, centred, one sentence of consequences, then Cancel and a red Block divided by a hairline — drawn with the app's existing alert skin, the pair of classes the sign-out confirm already uses, so no stylesheet changed. What this row actually needed was a migration, because the app could not build Block at all: PUBLIC_CONFESSION_COLUMNS has never selected `author_id`, deliberately, so every named post on screen was a name with no account behind it and there was nobody to block. 20261347 adds `named_author_id`, a stored generated column derived inside the row from `post_as`. That was checked on a real Postgres, the scratch one the grant audit replays: adding the column hands the key to the named rows immediately, the anonymous row that the live table really has (author_id set, post_as 'anonymous' — of the two rows on the project, one is that shape) ships nothing, an UPDATE to the column is refused with 'can only be updated to DEFAULT', and the author key's ON DELETE SET NULL means a post whose author's account is gone carries no key, so the Block row cannot be offered on it. Because that column does not exist on a project that has not run the migration, and a select naming a missing column fails the whole request, every confessions read asks for it and retries once without it if the server answers that it is missing: checked against the local double with that switch on (qa-harness MOCK_NO_NAMED_AUTHOR=1), the feed still lists all five posts and the named card's menu keeps Mute and drops Block — the feature is absent on an unmigrated project rather than the feed being broken. One store, not two: the block writes `profiles.blocked_users`, the uuid[] column 20261118's messaging gate already reads in both directions, so blocking the author of a post and blocking them from their profile are the same fact, and the reversible list the design asks for already exists at Settings › Privacy & access › Blocked people. Verified on the local double rather than asserted: Cancel leaves `blocked_users` empty and the post on screen; Block takes BOTH of that author's posts out of the feed, leaves them out across a reload, writes the key into the array, and unblocking from Settings brings both back. One store proves it: after blocking from the card, Explore › Ibrahim Sani's profile already reads 'Unblock' with 'You blocked this member. Unblock them to resume messaging.', and tapping it empties the array and returns all five posts to the feed. A Whisper's menu offers Mute and no Block, and the harness now fails if that changes. Differences, stated: the design writes 'Block Amina?' and 'She won't be able…She isn't told.'; the app prints the name as the card itself prints it (the same convention row 78 chose for Mute) and says 'They', because nothing on a post carries pronouns. The design's card is 290 px with the buttons side by side; the app's alert stacks them, so the row layout and the vertical hairline are set inline. And the card is portaled to the document body — inside a tab panel the feed's ancestor transform captures `position: fixed`, which is how this capture first printed the card at the bottom of the scrolled feed at 320 while its own box said it was on screen. Open, and the reason 20261342 sits unapplied: 'They aren't told' is true of the app but not of the database. `authenticated` holds column-level SELECT on `profiles.blocked_users` and `current_session_profile` is an all-rows policy (`active_app_session()`), so a signed-in student who asks for the column can read anybody's list; the app never asks (peer reads go through PUBLIC_PROFILE_COLUMNS, which omits it), which also means the client's 'this person blocked you' branch is permanently false. 20261342's `blocked_students` table with owner-only policies is the fix, verified absent on the live project and referenced by no code, and adopting it means re-pointing the messaging gate and adding a read path of its own."),
    ('post-recently-deleted', S4 + '99-recently-deleted-sheet.png', 'New',
     "Built to design p.99 at both widths and both themes, because row 98's confirm promises it: Settings › Recently deleted, with the line the frame prints — 'Posts are kept here for 30 days, then deleted for good. Only you can see this.' — and one row per deleted post showing its words, its countdown and a Restore. The post in this capture was deleted through the menu in the same pass, so the countdown reads 30 days left because it is genuinely 30 days old, not because a fixture said so. The data behind it is deliberate: 20261343 keeps deleted rows in `my_confessions()` and hides them from `can_read_confession()`, so this is the only screen in the app that can see them, and every other list filters on `deletedAt` again on the client so a stale read cannot put a deleted post back on screen. Restore calls the same PATCH with both columns cleared, and the post reappears in the feed, on My posts and on the profile with the comments and likes it never lost. Differences, stated: the design draws a photo thumbnail on each row, and this row has none because the post it lists has no media — the thumbnail rule is the feed's and is not repeated here; the design shows two posts at 26 and 11 days left, and this shows the one post that is really waiting; and the design's back control reads 'Settings' in words beside the title while the app's pushed header is a bare chevron, which is the shell's rule on every subpage rather than something this screen chose. Open: p.99 also promises 'Delete now' — permanent, with a final confirm — and that is not built; the only permanent path is `prune_deleted_confessions()` at day 31, which this migration schedules and leaves inactive until an owner turns it on, so an expired post stays restorable rather than vanishing on a schedule nobody approved."),
    ('post-archived', None, 'New',
     "Partly there after row 97: the owner's menu has Archive post, the flag is a column on the row, and an archived post leaves the discovery feed and the profile's Posts list at once while staying under My posts, where the card reads 'archived' and the menu row has become Unarchive post. Getting there exposed a bug worth recording: the feed rendered its list only in Feed mode, so My posts and Reported showed nothing at all — an archive would have been one-way. Both segments list their posts now. Not built: the Archived page the design draws — no filter, no list, no restore row — so today the only way back out of an archive is the same menu on a post that is still in My posts (the Archived page is p.100; Recently deleted, p.99, is built)."),
]

# Row 84, offline queue: written last so this is the note the dict keeps, and it
# supersedes the "Not built" guess in the earlier chapter.
CURATED += [
    ('home-offline', S4 + '84-offline-sheet.png', 'New',
     "Built to design p.84 at both widths and both themes, as the frame draws it: the sentence 'You’re offline. Showing saved posts. Likes will send later.' with the 17 px WifiOff mark on a `bg-fill` card inside the feed, under the tab row and above the posts, and the queued-actions line the design's own note asks for — '1 post waiting to send' behind a clock glyph, the glyph becoming a green tick on sync. Nothing here is invented copy; the two strings and the clock-then-tick are the frame's and the atlas's. Before this row the screen had neither: the earlier capture of this row was the loading skeleton with the network cut, because there was no offline write path at all. What the queue is: `src/lib/postOutbox.ts`, a per-account localStorage list (`gsu:post-outbox`) that holds a like as an intent (one entry per post, so liking and unliking offline cancels out instead of sending two calls) and a post as a draft, drained one at a time on reconnect, on mount, and on a six-second tick, stopping at the first failure so a rejected post cannot take the rest of the queue down with it. The queue has two limits, and both are The Door Book’s (U-020: “Queue max 50 actions or 24 h. Over that: msg-not-sent for chats, a banner for posts. Never drop silently.”) rather than ours. This row shipped the count at 40 and no age limit at all; the book supersedes the build, so it is 50 actions now, and nothing older than a day is sent. An item that passes the age limit is not deleted — it moves to a per-account `expired` list, the feed prints ‘1 post waited a full day and was not sent’ with a ‘Write it again’ button that puts those words back in the composer, queued likes get their own quieter line, and a queue that is already full refuses another like or another post with a sentence that names the ceiling instead of accepting an action that could never be sent. The older store shape (a bare array per account) still loads, so a phone that queued drafts under the 40-item build keeps them. Verified against the local double rather than asserted, and the harness step fails on each of these: offline, the like button takes its pressed state while `confession_upvotes?confession_id=eq.p1` stays empty; offline, a post puts '1 post waiting to send' on the screen and no row in `confessions`; back online, the line reads 'Post sent', the `confessions` row exists with the drafted text, the `confession_upvotes` row exists, and the store is empty again. Both limits are measured the same way, on the double, inside the step that shoots this row: a draft stamped 25 hours old is announced by the banner, is NOT replayed when the network returns (no `confessions` row carries its words), and stays on screen until the button hands it back into the composer; a queue seeded to 50 takes neither another like (the card does not move, the error banner names the ceiling) nor another post (the composer refuses with the same sentence and the store stays at 50), and that banner dismisses. Two bugs the capture caught, both older than this row. The first is fixed: `MainShell` also mounts a system-wide `OfflinePill` ('You’re offline · showing saved content') under the header, so Home was stacking two different offline sentences on one screen — the pill now stands down on the pulse tab and stays on every other tab, where it is still the only offline signal the app has. The second is fixed on this pass rather than left in the note: the minimised dock hid *every* non-active tab button, `> button:not([aria-current=\"page\"])`, Create included, so a student who scrolled the feed could not reach the composer until they scrolled back up. That rule predates this batch (`git log -S` puts it at the branch’s first commit) and this frame was the first place it bit. `src/styles/system.css` now collapses the labels and the counts but keeps Create as an absolute 60 px square on the right of the minimised dock, and which buttons are hidden is decided in `shell/TabBar.tsx` rather than by a CSS descendant selector, so the markup and the rule cannot drift apart again. Measured with the dock minimised at 375 and at 320: Create 60×58 on the right edge, the strip 68 px tall, no horizontal overflow, and Create opens the sheet from that state — which is what a second queued post needs. Differences and unbacked promises, stated: 'Likes and posts queue and send automatically' is true only while the app is open — there is no service worker and no background sync, so a post queued on a train waits until the student next opens GSU Connect with a connection, and the queue is per-device, per-account localStorage, so clearing site data or switching phones discards it; a queued item is removed from the store before it is sent, which is the deliberate trade-off of losing one draft to a crash over showing the same post twice; and a post with a photo is refused out right with its own sentence rather than queued, because a `File` cannot survive a reload, so that half of the design's sentence is not kept on purpose. The design prints the queued line at the foot of its 780 px canvas under the dock; the app prints it in the feed under the first post at the design's 13 px/secondary metrics, and counts posts only — queued likes are covered by the banner's own sentence, because a second line the design does not draw would be a different screen. At 320 px the notice card alone is taller than the room between the header and the dock, so the step only requires the line on screen where the viewport is tall enough to hold both, and says so in its log instead of forcing the frame. Two more things about the frame itself. The banner’s clearance is measured off the sticky tab strip’s own bottom edge rather than a fixed 76 px, because the fixed offset slid the sentence’s first line under the strip. And this row is shot with the device on P#110’s ‘Newest’: under the book’s default ‘Top’ the first post on this data is the class representative’s file card at 616 px, and the banner, that card and the queued line cannot share an 844 px viewport, so the frame would have to give up one of the three things p.84 draws. ‘Newest’ is a choice a student really can make (`src/lib/feedOrder.ts`, localStorage `gsu:feed-order`) and the chip in this capture reads ‘Newest’, so the frame says so itself; row 110 is shot on the default."),
]

# Row 85 (and the two poll rows re-shot after the bar fix it uncovered), appended last
# so these are the notes the dict keeps.
CURATED += [
    ('home-poll', S4 + '85-poll-live-sheet.png', 'Extend',
     "Built to design p.85 at both widths and both themes: the open poll with the vote cast, the chosen option ticked, every option\u2019s percentage printed and the countdown still running — the frame is the state between p.90 (before you vote) and p.91 (after it closes), and all three are the same component. What this row actually had to build is the frame\u2019s own note, \u201cTap an option \u2192 bar fills and percentage counts up\u201d. The bar already filled (a 700 ms width transition on a spring-shaped cubic-bezier); the number did not, it snapped to its value. `PollPercentage` is now a leaf component because the percentages render inside a list and the animation\u2019s state cannot live in the feed component: it rolls 0 \u2192 value over the same 700 ms with the same ease-out, and a later realtime tally update rolls from the number on screen rather than replaying from zero. The printed digit animates and the accessible name does not — the button\u2019s label carries the settled percentage, so a screen reader is never handed a frame of the count. Either reduced-motion setting (OS or Settings \u203a Appearance) prints the settled number, and the frame here is shot settled with reduced motion on like the rest of the atlas. The count-up is proven by sampling, not by claiming: the step allows motion, reads the digit every 40 ms and requires at least three distinct readings that only rise and end on 75 — a number that snapped would fail with one reading. The design\u2019s other note for this frame, \u201cHaptic: light\u201d, is now literally the call the vote makes; it was firing the picker-selection texture, which on iOS is a different engine call and cannot be seen in any frame. Three things the capture caught. The bars were invisible: the non-voted fill was rgba(120,120,128,0.14) painted inside a `bg-fill` track of rgba(120,120,128,0.12) — the same grey at almost the same alpha — so every bar drew at its correct percentage and could not be seen; the design\u2019s `bg-fill2` is the app\u2019s own `--fill-2` (0.2 light, 0.36 dark) and that is what it paints now, and the step measures both halves (drawn width against the option\u2019s percentage, fill colour against its well) so a bar that is the same surface as its track fails the row. Rows 90 and 91 are re-shot after it. The harness had a leak that row 85 was the first to hit: the double was reset once per viewport/theme while every row of a variant shares one page, so this row\u2019s cast vote left rows 90 and 91 staring at an already-voted poll until they timed out looking for a \u2018Vote for\u2019 button — every row now resets the double first, and only the double, because rows 78, 82, 83 and 84 build on the device-level stores inside their own step. And the frame\u2019s promise is only partly kept by design: p.85 shows percentages on an open poll with nothing on screen saying who voted, and the app refuses to print a single percentage until the viewer has voted (row 90\u2019s rule), so this state is reachable only after the tap — that is why rows 85, 90 and 91 are one component in three states rather than three screens. Differences, stated: the design\u2019s card is its mock persona\u2019s (\u201cBe honest: which is the real GSU breakfast?\u201d, two options, \u201c1,204 votes \u00b7 6h left\u201d) and the harness poll is Yusuf Adamu\u2019s with three options and \u201c4 votes \u00b7 46h left\u201d — a fixture difference, not a UI one; the design puts the question in the post\u2019s own words while the app keeps body text and poll question as two fields and hides the question when the body already asks the same thing, which is why this card shows one line of words above the options; the design\u2019s tick sits beside the option\u2019s words and the app\u2019s sits beside its percentage (p.90\u2019s own component does the same, so it was not moved for one frame); the app adds \u2018\u00b7 You voted\u2019 to the count line, which p.85 does not draw and p.91 does; and the voted option carries a green inset ring the frame has no equivalent of, kept because it is the only thing that marks the choice at a glance in the dark theme."),
    ('poll-before', S4 + '90-poll-before-sheet.png', 'Extend',
     "Re-shot after row 85, unchanged in meaning: the poll before a vote — the three option wells unfilled, the count line under them reading \u20183 votes \u00b7 46h left \u00b7 Results show after you vote\u2019 \u2014 the hours count down with the wall clock, so that number belongs to the run, not to the UI, and the action row beneath. The bars are inert until the vote is cast, exactly as the design draws it, and this is the one state where the app deliberately prints no percentage at all. Difference, stated: the design\u2019s own frame has five hundred votes and \u201841%\u2019 hidden in the wells; the app prints no percentage until the vote is cast, which is the same rule stated more strictly, and its harness poll has three options where the frame draws two."),
    ('poll-final', S4 + '91-poll-final-sheet.png', 'Extend',
     "Re-shot after row 85, and the re-take is the point: the chosen well is filled at its percentage with a tick and the count line ends \u2018\u00b7 You voted\u2019, and now the *other* wells really do show their bars. Until row 85 the non-voted bar was painted rgba(120,120,128,0.14) on a rgba(120,120,128,0.12) track, so this frame had been shipping two bars that could not be seen — the wording of the earlier note was true of the geometry and false of the pixels. Difference, stated: the design\u2019s finished state says \u2018Final results\u2019 when the poll closes; the app says \u2018You voted\u2019 while it is open and \u2018Final results\u2019 only once the close time has passed, so this frame is the open-and-voted state — the same card p.85 draws, reached the same way."),
]

# Row 92, the reshare sheet. Appended after the poll rows so this is the note the dict keeps.
CURATED += [
    ('reshare-sheet', S4 + '92-reshare-sheet.png', 'Extend',
     "Built to design p.92 at both widths and both themes, as the panel draws it: a bottom sheet of three rows over the post, each row a 30 px coloured icon tile — green for Reshare, blue for Add your own words, indigo for Share to… — a 17 px semibold label and a 14 px grey detail, chevrons on the two rows that are destinations, a grabber, and no heading of any kind. Before this row the two-arrow button on a feed card was a bookmark. `usePostEngagement` kept a per-device “reposted” flag, the icon turned green, and the toast read “Marked for resharing on this device. Use Share to send it.” Nobody else could see it, nothing appeared on a profile, and the count the design prints on the card could not have existed at all. What a reshare is now: a real row in `confessions` whose `parent_confession_id` points at the post it carries, published as the student who shared it (`createResharePost` in `supabaseService.ts`), which is the shape migration 20261344 describes and the only shape that can put a post on a profile and in front of connections. The count beside the action is fetched for the whole feed in ONE request (`fetchReshareSummaries`, a read on `parent_confession_id=not.is.null`) rather than a read per card, because forty cards would be forty round trips on campus wifi, and it is the number of rows this reader's own read returned — the honest count, not a server tally it cannot see. Undo is a hard DELETE (`undoResharePost`), deliberately: the soft path `deleteConfession` exists so a post keeps its comments and likes in Recently deleted for thirty days, and a plain reshare has no words, no comments and nothing to restore, so a soft delete would leave a row of blank paper in somebody's Recently deleted labelled as a lost post. `confessions delete` (20261126102053) already lets an author delete their own row, and a reshare is an ordinary row the reader authored. Verified against the local double inside the step that shoots this row, which fails on every one of these: the fixture's two reshares of p1 print “2” on the card; tapping Reshare writes exactly one row carrying `parent_confession_id=p1`, prints the book's own toast “Reshared to your profile”, and the count moves to 3; reopening the sheet, the FIRST row is Undo reshare — the book's “Already reshared → the first row becomes 'Undo reshare'” — and Reshare is not offered beside it; tapping it leaves 2 rows on the server and prints “Reshare removed”. The frame is then shot fresh, with the undo's toast allowed to expire first, because a picture taken through your own notification is a staged picture. Two bugs this capture caught, neither invented for it. The sheet was mounted where the feed renders, and the feed's container carries the pull-to-refresh transform, so its `position: fixed` descendant measured from THAT box: the sheet was laid out at top 2696 px of an 844 px viewport and not one row could be clicked (measured in the DOM before the fix: 375×78 at top 2696, `elementFromPoint` returning null). It is portaled to `document.body` now, like every other full-screen overlay. Second, `.scrim` arrives with `z-index: 50` from the stylesheet, above the sheet's own auto stacking, so the backdrop swallowed every tap on a row — the panel and its scrim now carry explicit z-index values, inline, for the reason two lines down. That reason: the stylesheet is at its cap. After this row `dist/assets/*.css` gzip to 43,004 bytes of 43,008 — the same number they measured before it was written, i.e. the sheet cost zero CSS. Every class in `src/components/feed/ReshareSheet.tsx` was checked against the built sheet before it was used, and the geometry the panel specifies that no shipped utility expresses (inset 30, 30 px tile, radius 9, 13 px gap, 62 px row, divider inset 24) is inline styles, which cost the sheet nothing. The unmigrated case is handled where it actually bites: `parent_confession_id` joins `named_author_id` as an OPTIONAL select column, and the feed's three read sites now retry through `dropMissingSelectColumn`, which strips whichever column the database says is missing. PostgREST fails an entire select that names a column the table lacks, so before this a project without 20261344 would have lost the whole feed read to a reshare count; now the read comes back without the column, the reshare map is empty, no card prints a count, and the feed survives — which is what a missing migration is supposed to mean. Stated plainly because it matters to anyone reading the number: 20261344 is applied nowhere, not the live project and not any real project, and every count above was measured against `qa-harness/mock-supabase.mjs`, whose `applyQuery` had to learn `not.is.null` (PostgREST negates the operator after it) for the read to mean anything. Whispers are deliberately not reshared — `canReshare` refuses an anonymous post, because the row's own sentence is “Shows on your profile and to your connections” and an anonymous reshare has no name to show it under, which is the same reason `PostShareSheet` already refuses to let a whisper leave Pulse as a repost; anonymous cards keep the old device-local mark and its honest label. Differences, stated. The panel draws four rows at once and annotates the fourth “Only shows if you reshared this”: that is a note about when a row appears, not copy a running app can print while showing it, so this sheet has three rows whose first one flips, and the undo row's detail says what the tap does instead. The first attempt at this file wrote a heading, “Reshare or quote”, and a subtitle, “Choose how this reaches your profile, Amina.” — the panel has neither, and a name interpolated into a sentence the design does not draw is the app writing its own screen, so both are gone. The panel's green tile is #00875a and the app paints its own `--brand` (#007a51 light, #2bd68c dark) from the theme rather than a literal, which is what makes the dark panel's green tile appear with no second value; `--sky` #0a84ff and `--indigo` #5856d6 are the design's blue and indigo almost exactly; the undo tile is one literal grey #8e8e93 in both themes where the dark panel lifts it to #9c9ca3, because the app owns no token for system grey and a new one cannot be bought at 4 bytes of room. “Share to…” has no detail line, as drawn, and opens the destinations sheet row 79 already built. “Add your own words” closes the sheet and opens the composer already set to a named post in the original's category — the step asserts that it arrives there as a NAMED composer with the original embedded — which is what row 93 built, and the assertion is written against that now. It used to demand the title “New post”, which was true the day row 92 shipped and stopped being true the day row 93 landed, and it sat RED for two rows because nothing re-ran it. Lesson, written down because it is not specific to this frame: a curated row is a measurement, and a measurement nobody re-takes is a claim that decays. The four frames on this row's sheet were re-shot after rows 93 and 94 and came out byte-identical, so the picture never lied; the sentence beside it did, and now it is the sheet's own assertion that says ‘Reshare’. The count is printed beside the two-arrow action, where the app puts every other count on that row, rather than under the card as “Reposter avatar stack · 2 reposts”, which is row 94's card and its frame. And at 320 the second label loses its last letters (“Add your own wor…”) where the 390 px panel keeps them whole; the row truncates instead of wrapping to three lines, because a taller sheet pushes the third row off a 640 px viewport."),
]

# Row 93, the quote composer (The Door Book, chapter 04 P#093).  Appended after row 92 so
# it supersedes the "Not built" line the chapter-04 pass left for the same design name.
CURATED += [
    ('reshare-quote', S4 + '93-quote-sheet.png', 'Extend',
     "Built to design p.93 at both widths and both themes.  The frame IS the app's composer - the "
     "sheet row 46 and row 92 already open - with two things changed and three things taken away, "
     "because the panel draws a composer and nothing else, and building a second composer beside "
     "the first would be inventing a screen the app does not have.  Changed: the title reads "
     "\u2018Reshare\u2019, and the original post is embedded below the words as the panel draws it - "
     "avatar, name, the author's role badge, and the post's own text, so a quote can be read where "
     "it is written instead of after a tap.  It has no remove control: what is quoted is quoted, "
     "and the alternative is a reshare whose parent is silently dropped.  When the original is gone "
     "the card is replaced by \u2018Post unavailable\u2019, the case the book asks for, and a post that "
     "has not arrived in this reader's feed yet is looked for in the reader's own pending submissions "
     "before that is concluded.  Taken away, and this is the part a passing look misses: the "
     "anonymous toggle, Photo and Poll are hidden while a quote is in the composer.  Not for looks.  "
     "The submit path for a quote publishes through `createResharePost`, which writes the reshare as "
     "a NAMED row with the parent set - a whisper quote would print a name it is not allowed to "
     "print, and a photo or a poll would be accepted by the interface and then thrown away by the "
     "write, which is the worst kind of control: one that looks like it worked.  The harness asserts "
     "their ABSENCE in the DOM, not their presence.  Published against the local double, the step "
     "reads back exactly one new row carrying `parent_confession_id=p1` whose text is the student's "
     "own words - the quote is a real post with a parent, not a decoration - and prints \u2018Reshared "
     "to your profile\u2019, then deletes what it wrote so the next capture sees two reshares again.  "
     "Offline, the composer already queues a post rather than losing it, and the queue now carries "
     "the parent with it (`parentId` on `QueuedPostDraft`, and `flushQueue` picks `createResharePost` "
     "when a draft has one): a quote typed with no wifi is still a quote when the wifi returns, and "
     "not an ordinary post that forgot what it was quoting.  Differences, stated.  The panel shows a "
     "composer stripped to words and the original - no identity line, no audience chips, no "
     "category, no character counter - where the app's composer is the same surface it uses for "
     "every post and keeps all of them; the chips are kept because a quote reaches an audience the "
     "student chooses, and hiding that choice to match a picture would remove a control the app "
     "cannot do without.  The embed sits BELOW the words as drawn, not above.  The original's text "
     "is clamped to four lines where the panel fits two, because this is a composer being typed in "
     "and the words belong to the student.  And the panel's author carries a verified check; the "
     "app prints the role the account actually has (a Class Rep badge for Ibrahim Sani, who is one) "
     "rather than a checkmark nothing in the data can back.  The posted reshare card - avatar stack, "
     "\u2018N reposts\u2019 - is row 94, and the delete path for a quote is not in this row: deleting an "
     "original today leaves its quotes pointing at a row that is gone, and what they should render "
     "in a feed is row 94's question, and row 94 answers it: the embed inside the card reads "
     "\u2018Post unavailable\u2019 and the reshare's own words stay."),
]

# Row 94, the reshared card (The Door Book, chapter 04 P#094).  Appended after row 93 so it
# supersedes the "Not built" line the chapter-04 pass left for the same design name.
CURATED += [
    ('post-reshared', S4 + '94-reshared-sheet.png', 'Extend',
     "Built to design p.94 at both widths and both themes: the resharer on top, then the original "
     "untouched inside.  The top line is a 14 px two-arrow glyph and 13 px semibold grey naming the "
     "person who shared it; under it the reshare's own words, if they added any; then the SAME embed "
     "row 93 writes - face, name, role, the post itself - unclamped here, because this frame's "
     "sentence is \u2018the original untouched\u2019; then the card's own action row.  The menu button rides "
     "on the top line, because a reshare card has no author row of its own to hang it on and undo has "
     "to stay reachable (row 92).  One block, defined once in `renderPost` and used by both card "
     "variants, and that is the bug this row cost: the first version hung it on the last return in the "
     "function, while the Home feed renders the `hideScopeSwitcher` variant - the frame every row from "
     "69 onward is shot in - so the capture reported \u2018expected 3 reshared cards, got 0\u2019 with the "
     "fixture's rs1, rs2 and rs3 plainly present in the DOM.  The mapper was the suspected cause and "
     "was not it: `mapConfessionRow` has written `parentId` from `parent_confession_id` since row 93, "
     "and the bundle served to the browser contained the branch.  Verified against the local double "
     "inside the step that shoots this row, which fails on every one of these: three reshared cards; "
     "3/3 top lines PLAIN TEXT (the element is a `<p>` with no `button` or `a` ancestor); 2/2 reshares "
     "of p1 carrying the original whole, name and full sentence; 1/1 reshare of a post that is not in "
     "the table reading \u2018Post unavailable\u2019 while its own words stay.  Three separate 375-light runs "
     "produced byte-identical PNGs, and `dist/assets/*.css` gzip to 43,004 of 43,008 bytes - unchanged "
     "by this row, because the single new utility this markup wanted (`pt-3.5`) was replaced with "
     "`pt-3` rather than spent.  Two things the row deliberately does NOT do.  The book's \u2018top line "
     "-> resharer's profile\u2019 is not wired: that is P#462, which does not exist yet, and a line that "
     "looks tappable and is not is worse than a quiet one, so the step asserts the ABSENCE of a control "
     "instead of adding a dead one, and the wiring is recorded here as owed.  And the deleted case is "
     "only half a fix, stated plainly because the reason matters: migration 20261344 declares "
     "`on delete set null`, so HARD-deleting an original clears the child's `parent_confession_id` and "
     "the row falls back to an ordinary post and never shows the box.  The box is reached while the "
     "original still exists but is not visible to this reader - hidden, unapproved, outside the "
     "audience, or deleted and not yet purged.  The real answer is the soft delete rows 99 and 100 "
     "already carry for a normal post; the migration was not touched in this pass, and 20261344 is "
     "applied nowhere, so every number above is measured against `qa-harness/mock-supabase.mjs`.  "
     "Differences, stated.  The panel's card shows no resharer words at all - it is the plain repost - "
     "so these frames are the quote case row 93 publishes drawn as a card; the plain repost is the "
     "same card with the words missing, and the the fixture's reshares all carry words.  One cost of sharing the embed with row 93, and it bit immediately: the box answered to `quote-original` in both frames, so as soon as the feed contained reshares, row 93's capture hook resolved to four elements and its own step could no longer find the composer it was sent to prove.  The card answers to `reshare-original` now and the composer keeps `quote-original` — one hook per frame, because a test id shared by two screens is a test that quietly stops meaning anything.  Re-running rows 92, 93 and 94 after this row and after the fixtures gained g1 and g2 produced twelve byte-identical PNGs across all four variants, which is why their plates were left as they were rather than re-composed.  The app prints "
     "the reshare's OWN action row and its own counts, because likes and comments land on the row the "
     "student published; the panel puts the original's numbers (1.2k, 84, 31) under the original's "
     "text, which would credit a reshare with engagement it did not earn.  There is no reposter avatar "
     "stack under the card: the reshare count sits beside the two-arrow action, where the app puts "
     "every other count on that row, which is row 92's decision kept.  The embed is a hairline "
     "rounded box as row 93 draws it; the panel puts the original on the card's own surface with a "
     "department-and-level line (\u2018Mass Communication \u00b7 300L\u2019) the public post read has no field for, "
     "so the app prints the role the account actually has.  And at 320 the embedded author's name "
     "truncates to \u2018Ibrahim S\u2026\u2019 where the 390 px panel keeps it whole, because the box is inset 16 px "
     "on each side and carries an avatar, a name, a role chip and a badge on one line."),
]

# Row 86, the post with several photos (The Door Book, chapter 04 P#086).  Appended with the
# other chapter-04 rows so it supersedes the "Not built" line the pass left for it.
CURATED += [
    ('post-multi', S4 + '86-multi-sheet.png', 'Extend',
     "Built to design p.86 at both widths and both themes.  A post's attachments live in "
     "`confession_media` (migration 20261345) as one row per file with its own position, kind, "
     "duration and alt text, which is why three photos are three objects that can be deleted "
     "singly rather than one array to read-modify-write.  `fetchPostGallery` reads the WHOLE page "
     "of cards in one request (`confession_id=in.(ids)`, ordered by position) and not a request "
     "per card, and it is wrapped rather than folded into the feed query for the reason row 92 "
     "learned: on a project that has not run 20261345 the table is absent, and there it returns "
     "an empty map, no card draws a strip, and the feed is whole.  Only `kind = 'image'` items "
     "join the strip - a video is row 87 and a voice note is row 88, and neither is a photo "
     "pretending to be one.  The card then does what the panel draws: the current photo at 76 % "
     "of the strip so the NEXT photo peeks past the right edge, which is the only thing on the "
     "frame that says the card can be swiped; a dark pill reading \u20181/3\u2019; and the dots under the "
     "strip with the reached one stretched from a 7 px circle into an 18 px brand pill.  A tap "
     "opens the viewer AT the photo that was tapped, and the single-tap gesture on the card's "
     "double-tap surface opens the photo currently in view rather than the first one.  Two "
     "photos is the minimum for a strip: one attachment stays the ordinary card, and the fixture "
     "carries a one-photo post to prove the carousel is not simply painted on every media post "
     "(the step asserts zero strips on it).  Everything the row claims is measured in the step "
     "that shoots it, against `qa-harness/mock-supabase.mjs`: 3 photos in the DOM, chip reading "
     "\u20181/3\u2019, `scrollWidth > clientWidth` so the strip really is swipeable; after a swipe the chip "
     "reads \u20183/3\u2019 and the widest dot is the third; tapping \u2018Photo 2 of 3\u2019 leaves a rendered image "
     "over 200 px wide whose source is the SECOND file, which is the frame's other sentence - the "
     "viewer opens at the photo, not at the post; then Escape, and the strip is returned to 1/3 "
     "before the frame is shot, because a picture taken mid-swipe is a staged picture.  Cost, "
     "measured: `dist/assets/*.css` gzip to 43,004 of 43,008 bytes - unchanged by this row.  "
     "Every measurement the strip needs (snap type, the 76 % basis, the 8 px gap, the dot widths, "
     "the chip) is an inline style, because the stylesheet has 4 bytes left in it and none of them "
     "were spent.  Three separate 375-light runs produced byte-identical PNGs.  One bug the "
     "capture caught, and it is the one worth reading: the chip was first pinned to the "
     "container's right edge, which - because the strip's whole trick is that there IS a photo "
     "peeking there - put the count on the NEXT photo instead of the one being looked at.  The "
     "frame showed it and no assertion did, so the step now measures the chip's box against the "
     "current photo's box and fails if it falls outside it; the shipped frame is the corrected "
     "one.  Stated plainly, because it is the row's real limit: the CARD is built and the "
     "COMPOSER is not.  The post sheet still attaches one photo (`media_url`), so a multi-photo "
     "post exists only where `confession_media` has rows for it, and 20261345 is applied nowhere - "
     "not on the live project and not on any real project.  Building the picker is row 46's "
     "composer, not this frame, and the book's \u2018up to 10\u2019 is a rule for that picker; nothing in "
     "the card caps the list, since a card should draw whatever the table holds.  Differences, "
     "stated.  The panel puts the caption UNDER the photos and the action row under that; the app "
     "prints the words above the media on every card it owns, and this row did not reorder the "
     "feed to agree with one frame - the photos still sit between the caption and the actions, "
     "exactly where the single photo of row 69 sits today.  The panel's card is the signed-in "
     "student's own post with a verified check beside the name; the fixture gives the photos to "
     "another student so the card does not wear the owner's menu rows, and the app prints the "
     "role the account actually has (a Student chip).  The peek is 24 % of the width rather than "
     "the panel's sliver, because at 320 a narrower peek reads as a layout bug instead of an "
     "affordance.  And the viewer opens on one photo: swiping BETWEEN photos inside the full "
     "screen is P#114's own frame, not this row's claim."),
]

# Row 110, the feed-order control from The Door Book: written last so it supersedes the
# "Not built" line the chapter-04 pass left for the same design name.
CURATED += [
    ('feed-order', S4 + '110-order-sheet.png', 'New',
     "P#110 `feed-order` — the one ADD on The Door Book’s Chapter 04/05 control list, built and shot at 375 and 320, light and dark. What the book draws and the app now has: the three tabs left-aligned 24 px apart with the underline following the label’s own width (63 px of rule under a 63 px word, not the tab’s box), and at the right end of that strip a pill — `--fill`, 13/600, radius full, 72×30 inside a 44 px hit box — printing the current choice with a 14 px chevron after the word. Tap opens ‘Order posts by’ as a chromeless sheet: two `role=radio` rows (Top on a brand Sparkles tile, Newest on a sky Clock tile, a hairline between, the chosen row carrying a 28 px brand check), each 84 px tall, then ‘Choose what my feed shows ›’ on an indigo SlidersHorizontal tile — that tile closes the sheet and opens the real feed-setup picker, which is the door the book wires it to. Default is Top and the choice is remembered per device (localStorage `gsu:feed-order`, `src/lib/feedOrder.ts`): proven by reload, the chip still reads ‘Newest’ and the feed is in the same order. The reorder is real, not a label — the ANONYMOUS confession that sits third under Top moves to second under Newest, because the store ranks by `upvoteCount + 2 × replies` with recency as the tie-break. The chip is on For You only: Connections and Campus draw no chip, as the book requires. DEC-13 at 320 px drops the word and keeps a 44×30 square with `aria-label` ‘Feed order: Top’, and the strip overflows by nothing at either width. One store now backs both places that order a feed: the Whisper header’s chip reads and writes the same key where it used to keep a private top/newest state, so a phone has one idea of how its posts are ordered. Differences and gaps, stated: the book’s Top sub-line reads ‘What matters to you first’ and the app prints ‘Most liked and discussed’ — nothing in this app knows what matters to a student (no interest profile, no ranking signal beyond the votes students cast), so the book’s sentence would be a promise with no code behind it and the honest one was kept. The book measures its pill at x=296 in its own 390-wide frame and its sheet tiles at 46 px with 14 px radii; the app’s tile is 44 px at radius 12 and the 84 px rows are set inline, because the stylesheet is at its 42.0 KB budget cap, arbitrary utility values are not in the shipped CSS, and `.gx-row` shorthand padding outranks a utility class on the same element — the sizes the eye judges are in the capture and measured; the ones that would cost a new rule reuse the app’s existing tile. At 320 px the Top row grows to 89 px because its sub-line wraps at that width, which the 390 frame never has to show. Not verified: this is the local double’s handful of posts — the rule is proven to change the order of that data, and ‘Top’ over a real term’s feed has not been looked at by a student."),
]


# Row 87, the video post (The Door Book, chapter 04 P#087 `post-video`).  Written last so it
# supersedes the "Not built" line the chapter-04 pass left for the same design name.
CURATED += [
    ('post-video', S4 + '87-video-sheet.png', 'New',
     "Built to design p.87 at 375 and 320, light and dark.  The card is the panel's argument in "
     "one sentence: a video arrives as a POSTER, not as motion.  `confession_media` (migration "
     "20261345, branch only, applied nowhere) grew a `poster_url` column for exactly this, and "
     "the card plays it with `preload` set to none when a still exists.  Measured against the "
     "local double: 0 bytes of the clip fetched before the tap, against a 58,768-byte file.  "
     "Why a column instead of letting the browser paint the first frame: `preload=metadata` was "
     "the first attempt and it is not a data promise.  Counting the responses on the same page "
     "load, Chromium had taken all 58,768 bytes before anything was tapped, because a browser "
     "that has read a WebM header has every reason to keep reading.  The panel's own reason for "
     "the poster is 'it saves data on campus Wi-Fi', so a poster that downloads the clip is not "
     "the frame's poster.  After the tap the same run shows 117,536 bytes, which is the file "
     "twice: the card's element and the full-screen element each pull it, and the second is a "
     "ranged read the dev server does not mark cacheable.  Stated, not smoothed over.  "
     "Everything else the frame lists is in the card and was driven in the capture: tap the "
     "poster plays IN PLACE and MUTED (the step fails if `currentTime` moves while `muted` is "
     "false), tap again brings sound, holding the finger 420 ms pauses and swallows the tap that "
     "would otherwise follow, expand opens a full-screen player whose scrubber is what makes it "
     "worth having (commanding 60 percent moved the clip to within the placeholder's own two-"
     "second keyframe interval, and the printed elapsed time follows the playhead), and the "
     "progress bar exists ONLY while it is playing - the resting frame is asserted to have no "
     "`progressbar` at all.  Autoplay is opt-in and decided in one function, "
     "`decideVideoAutoplay` in src/lib/postVideoPrefs.ts, which is the only place the four rules "
     "are written down: the switch (Settings > Data and storage, `gsu_video_autoplay`, off at "
     "launch), Lite Mode, a cellular link, and Reduce Motion, which outranks the switch because "
     "a moving picture is motion.  The step measures both directions: with Reduce Motion on it "
     "asserts the clip is NOT moving, and after turning the switch on and dropping the motion "
     "preference it asserts a card that crosses the half-visible line starts by itself, quietly "
     "- and that scrolling it out of view stops it again.  The four frames are shot in the first "
     "of those states, Reduce Motion on and the switch off, which is what a student sees on "
     "day one.  One deviation from the drawing, and it is measured: the panel's play disc is a "
     "dark translucent circle, and computed over this fixture's own pixels the bare 0.62-alpha "
     "disc separates from the picture behind it by 1.19:1 - on a night shot there is no button.  "
     "The disc is therefore 84 CSS px of `rgba(14,21,19,0.88)` with a 2 px light ring and the "
     "existing drop shadow.  Sampled off the painted card: triangle on disc 18.56:1, badge edge "
     "on footage 4.09:1, disc face on footage 4.51:1, badge face luminance 0.007 against a "
     "surround of 0.017 to 0.205.  The step re-computes those numbers on every run and fails "
     "below 4.5:1 for the mark and 1.6:1 for the edge, so a future fixture cannot quietly make "
     "the button invisible.  The media box is 343 by 429 CSS px at 375 - the same 4:5 the "
     "accepted row-86 strip uses, and the panel's own proportions.  The length printed on the "
     "poster is `duration_seconds` from the media row (0:03), because with nothing fetched the "
     "file's own clock is not known yet; the drawing prints 0:24 for its longer clip.  Both card "
     "variants draw it, the one Home renders and the one the anonymous feed and My-posts render, "
     "which is the trap row 94 already caught.  A post with a clip AND photos draws the clip "
     "first and then the strip.  Room for the component came from deleting dead CSS, not from "
     "raising the cap: ten unused rules, 3,705 uncompressed bytes, and the shipped bundle is at "
     "42,694 of 43,008 gzipped bytes, 314 under a cap this pass did not move.  Open and stated: "
     "the clip and the still are GENERATED placeholders - public/qa-placeholder-clip.webm, "
     "58,768 bytes, 576 by 720, 3.17 s of vp8/opus, and public/qa-placeholder-poster.jpg, "
     "22,604 bytes, drawn with canvas and recorded with MediaRecorder inside the kit Chromium, "
     "because this box has no ffmpeg - and both are labelled QA PLACEHOLDER CLIP on their face.  "
     "No student media is in this repository.  Not verified, said plainly: an MP4 straight from a "
     "phone has not been through this (no encoder here), so the second request behaviour above is "
     "measured on a WebM only; the Settings row that writes the switch is in the code and shares "
     "the store the card reads, but this row's frames are the feed, not that screen; the design "
     "puts the caption UNDER the media and the app puts it above, which is the card order row 86 "
     "shipped with and this row did not change; and the poster is a stored still rather than a "
     "frame the client decoded, so it is only as faithful to the clip as whatever wrote that row.  "
     "Re-running rows 86, 92, 93 and 94 after this landed kept all sixteen of their captures "
     "green, and the plates moved for a reason worth recording: the double recomputes its "
     "relative timestamps when it restarts, so the minute labels shift between processes - two "
     "runs inside one process are byte-identical (checked: 07beaed4b1fa twice).  The earlier "
     "belief that those plates were byte-stable across the whole pass was wrong, and it was wrong "
     "because the comparison compared a capture with itself: the harness copies its frames into "
     "the plates directory before anything is hashed.  Compare against git, not against the "
     "directory."),
]

# Row 88, the voice note and the colour card (The Door Book, chapter 04 P#088 `post-voice-text`).
# Written after row 87 so it supersedes the "Not built" line the chapter-04 pass left for the
# same design name.  Four sheets, because the panel draws two looks and the row has four states.
CURATED += [
    ('post-voice-text', S4 + '88-voice-sheet.png', 'New',
     "PLACEHOLDER MEDIA: the voice note is a generated placeholder, not a student recording.\n"
     + "Built to design p.88 at 375 and 320, light and dark, and in four states rather than one: the voice band at rest, the band played to its head, the anonymous band wearing its tag with the colour card under it, and the post detail the colour card opens.  The panel is a variant-set of two looks and each one had to be drawn, not described.  VOICE.  A note is a `confession_media` row of kind audio with a `duration_seconds` (migration 20261345), and the band prints that number at rest, because at rest NOTHING IS LOADED: the element is `preload=none` and the step counts responses on the pathname, measuring 0 bytes in 0 requests before the tap and 59,946 bytes in one request after it.  Row 87 is the reason this is the shape: its `preload=metadata` attempt took the whole file before a finger moved.  The file is /qa-placeholder-voice.webm, a generated 19.3-second speech-shaped hum recorded by the kit's own encoder - a placeholder, no student's voice, and the fixture says so.  The waveform is data, not a texture: 30 bars laid out from an FNV-1a hash of the media url, so the same note draws the same shape on every device and every re-shot plate, and bars are coloured up to the playhead - measured 20 green against 10 grey at 12.5 seconds into the file.  It is `aria-hidden` and deliberately not scrubbable: the panel gives this card two interactions, play and the speed chip, and the chip's cycle 1x / 1.5x / 2x is asserted end to end, with the element's own `playbackRate` following it.  VOICE MASKED.  The tag shows on anonymous voice posts only, which is a two-sided test: it is on the anonymous card and NOT on the signed one.  In this app an anonymous post in the feed is the Whisper card, always deep indigo (design p.105), so the band and its tag are drawn in an on-indigo tone - white bars, white duration, the pill at white 0.14 - and the tag's own text measures 9.649:1 off the painted plate.  COLOUR CARD.  The look is the POST's, so it is a column: `confessions.text_style` (migration 20261348, branch only, applied nowhere) is nullable and CHECKed to violet, rose, amber, green, blue, ink.  Three homes were rejected for it.  `gsu_accent` is the reader's own colour, and two students reading one post must see one card.  `media_type` already answers a different question - what the attachment IS - and the value a card needs is a presentational name on a text post that has no attachment at all.  A row in `confession_media` would mean a media row for a post whose whole point is that it has no media.  The read keeps the feed alive on a project that has not run the migration: `text_style` sits in OPTIONAL_CONFESSION_COLUMNS, so a database that has not seen 20261348 loses colour cards and keeps its feed, rather than failing the whole select for one column.  An unknown name falls to null and draws the ordinary card.  The card is 343 x 258 CSS px at 375 against the panel's measured 343.8 x 257.2, radius 24, type 30 px at weight 800 in white, and the entire card IS the button - the panel's only interaction for this look is Colour card to Post detail, which the step proves by tapping the card and landing on the detail's reply composer.  The feed's gutter is 16 px where the panel draws 15: the one dimension this card gives up, and it is the gutter every accepted card in this chapter uses.  CONTRAST, and a measurement that lied first.  Sweeping the card for its brightest chromatic pixel reported 1.37:1 on the violet card and 2.16:1 on the panel's own drawing, and both numbers were wrong for the same reason: the anti-aliased shoulder of a white letter over coral is a pale tint of the card, so a brightest-pixel sweep finds the edge of the type and calls it the field.  Comparison/tools/signup/contrast.py drops the rows that carry type, and the same two cards then measure 3.77:1 (the panel's) and 4.228:1 (this one, violet), with green at 3.635:1 and ink at 10.331:1. The row rule lied once of its own accord: a row was dropped for containing ANY near-white pixel, and the rounded corner of a card over a light page is near-white, so a card whose gradient is near-achromatic — the ink one — had every row dropped, no field left, and white measured over an empty sample is the arithmetic for white over black. That is where the 21:1 this note first printed came from, and it was never a measurement of the card. contrast.py now counts a near-white run as type only when it sits inside the card and is short enough to be a letter stroke, and it falls back to the lightest pixel of any colour when nothing clears the chroma gate, and says so in its output; the step refuses any sample that ends with fewer than 400 field pixels, because a ratio over nothing is a pass with nothing behind it. Each sampled plate is saved beside the row's shots, with the card's document-space y in the log line — every card centres to the same viewport rect, so the crop alone could not tell violet from ink. Re-measured from the fixed tool: violet 4.204:1 (375) and 4.244:1 (320), green 3.635:1 and 3.677:1, ink 10.331:1 and 10.371:1, the Voice masked pill 9.649:1 with 2,273 pixels of its own surface behind it, light and dark alike. The re-run wrote byte-identical screenshots.  The palette that ships is the panel's hues, not a darkened copy of them; the first version of this note claimed the design failed contrast and the corrected measurement says it does not.  A BUG THE ROW FOUND.  The feed rendered a photo box for any post with a media url, whatever the media was, so a voice post drew a broken image and downloaded its own note as a JPEG would - 59,948 bytes before any tap, counted off the response.  The box is now gated on the media not being a voice note, which is what the panel means by 'No photo box is wasted'.  NOT IN THIS ROW.  Create has no colour picker and no recorder, so nothing in the app writes `text_style` yet - the fixtures do, and the double's column guard already refuses an author PATCH that names it, since a card that has been quoted elsewhere must not change colour afterwards.  The composer's voice capture belongs with P#462 and the Create rows, which is where the write path will land.  The transcript a media row can carry is read and attached to the element for screen readers, and is not printed on the card, because the panel prints no transcript."),
]

# Row 89, second pass (The Door Book, chapter 04 P#089 `post-cards`, design p.89; its page is
# p.626, atlas 269).  Supersedes the chapter-04 pass's "Not built as drawn" line for the same
# design name, and supersedes its premise too: the pass was scoped as "the cheapest of the row's
# six doors", and measuring the app first showed there was no cheapest door — no deal type, no
# table among the 55, no occurrence of "Sponsored" in src/.  So this is a data domain plus one card
# family tile plus the screen it opens, not a restyle.  Written after row 88.
CURATED += [
    ('post-cards', S4 + '89-deal-sheet.png', 'New',
     "Built the deal door of the five-card row, and it needed a schema first: 20261349_partner_deals.sql"
     " adds public.deals (live rows only, readable only while valid_until is in the future, and no client"
     " write path — a student app cannot publish an advertisement), phase1_private.deal_claims, whose"
     " (deal_id, account) key is what ‘one use per student’ actually means, phase1_private.deal_reports,"
     " and public.deal_code, which mints the 8-digit code split 4+4 behind a fixed 60-second window so a"
     " double tap hands back the number already in the caterer’s hand instead of rotating it.  "
     "Two sheets follow this row, because the panel’s tile opens a page: p.89’s card and p.626.  "
     "Measured at 375 and 320, light and dark.  The card is 343 x 76 at 375 and 288 at 320 — the feed’s own"
     " column, not a second gutter — at radius 22 with a 1 px inset ring; the icon tile is 52 x 52 at radius"
     " 16 in the plate’s own rgb(255,149,0) carrying a 26 px tag glyph; the title is 16 px semibold and the"
     " secondary line 13 px reading ‘Sponsored · Mama Put Kitchen’, the panel’s rule that a deal always says"
     " Sponsored; the pill is 60 x 32 fully round at 14 px semibold, and it is painted, not clickable — the"
     " whole card is one button, because nested buttons would give one row two answers to one tap.  "
     "Off painted pixels the pill’s type measures 4.678:1 in light and 7.973:1 in dark.  The page: hero 260,"
     " sheet pulled 24 over it at radius 30, badges 11 px bold uppercase, title 26 px bold at -0.03em,"
     " partner line 14 px with the verified mark, the code card at radius 24 holding a 120 px white tile with"
     " a 104 px symbol inside it, the digits 18 px bold monospace at 1.8 px tracking, three grouped rows at"
     " 52/62/52 px.  The Sponsored badge is the app’s gold ink on gold soft (6.274:1 light, 10.653:1 dark):"
     " the panel draws rgb(245,163,0) type on rgb(245,163,0) at 20 per cent, which is 1.78:1, and tokens.css"
     " already says of that hue ‘fill, never body text’.  What p.89 asks and this row does not answer, said"
     " plainly: the design draws five tiles and this pass builds one, the other four still being the passes of"
     " p.435, p.355, p.401 and p.365; p.626’s bookmark is absent because saved_posts.post_id is a foreign key"
     " to confessions and a bookmark that saves nothing is the empty shell this chapter keeps refusing; nothing"
     " routes to a deal, so Share sends the app rather than a page that would not open; Directions is the"
     " phone’s map, because the panel’s Campus map does not exist yet, and its ‘4 min walk’ is distance_m"
     " divided by a city walking speed rather than a route; and the tile is dark at launch — sponsored_posts"
     " is off, the feed does not read the table at all while it is, and the server refuses the code behind the"
     " same switch, so the capture was taken with the switch thrown in the harness and the dark-state half is"
     " proved in the same run (0 tiles).  report_deal is deliberately NOT gated: hiding an advertisement must not"
     " withdraw the way to complain about it."),
]


# Chapter 20 · Lecturer & Office Tools (The Door Book rows 642–667, design pp.642–667).
# First pass for this chapter. Every row opens through the app's own `?staff=<id>` door,
# signed in as the local double's lecturer persona. Screens run on screen-level local
# state: the persistence layer (20261352_staff_tools.sql) is written on the branch and
# not applied, so every write control reports its result but nothing survives a reload.
ST = '/comparison/design-vs-app/staff/app/'
CURATED += [
    ('lect-home', ST + '642-lect-home-sheet.png', 'Rebuild',
     "Built to design p.642: Teaching large title with the signed-in lecturer's own name and department, the brand-glow Start attendance hero (CSC 301 · LT2 · 8:00 AM), My classes (CSC 301 128 students -> chat-course; CSC 205 96 students -> my-classes), Tools (Post announcement, Sent announcements 12, Question poll, Office hours) and Student questions 2 / Mark answers and files. The table marked this row 'staff' against the app's student-only Campus home; the tab bar in the frame is the Campus bar, kept behind the three tab screens in the chapter."),
    ('role-tools', ST + '643-role-tools-sheet.png', 'New',
     "Built to design p.643: the six role cards with the frame's own tints (Class rep, Lecturer, Office, Management, Moderator, Admin) and their subtitles. The Class rep, Lecturer and Office cards open chapter-20 screens; Management, Moderator and Admin go to their own chapters' rooms (Management/Moderator open the app's own panels; an unavailable door says so). Reachable from Profile and Settings 'Role tools' rows, shown only for accounts holding a staff role or grant."),
    ('classrep-home', ST + '644-classrep-home-sheet.png', 'Rebuild',
     "Built to design p.644: CSC 200L · Class rep nav, the Waiting 6 / Class size 84 stat cards, then Classmates waiting 6, Post to class (See who read it), Class attendance, Invite codes and Look after the class group. The wiring table in the Book names three required doors not drawn with a tap (Remove, sign-ups, Post); they open class-moderate, classrep-approvals and classrep-post from this row, and 'Look after the class group' also opens class-moderate. The icon set has no ClipboardList/Ticket; CalendarCheck and Tag stand in."),
    ('class-moderate', ST + '645-class-moderate-sheet.png', 'Rebuild',
     "Built to design p.645: Moderate nav, the reported message card with Sani Garba's quote, Posted / Reports facts and Remove message (dangerFill), Pause Sani for 1 day, Report to moderators; each control toasts the Book's own sentence. The frame's laughing emoji is removed per the repo's no-emoji rule."),
    ('classrep-approvals', ST + '646-classrep-approvals-sheet.png', 'New',
     "Built from the Book's row 646 and design detail: CSC 300L · sign-ups, '4 classmates waiting' with only-your-class line, Zainab Aliyu (Vouched by Hauwa · ID uploaded) with Approve -> 'Approved' and Blessing Eze (No proof yet) with Ask admin -> 'Sent to admin', plus Approve all with proof -> '3 approved'. Face photos in the frame are not in the app for these names, so initials avatars stand in."),
    ('classrep-post', ST + '647-classrep-post-sheet.png', 'New',
     "Built from the Book's row 647 and design detail: Post to class, CSC 300L · Mass Communication — 142 students will see this, the Preview quote with the class-rep message, the Pin to top for 48 hours toggle, the Seen by 96 · Not yet 46 line with a see names door, and Post to class landing on office-readcounts as the Book's wiring names."),
    ('ambassador-codes', ST + '648-ambassador-codes-sheet.png', 'New',
     "Built from the Book's row 648 and design detail: Ambassador nav, 14 of 20 codes left · Refreshes Monday 8:00 AM, Joined this week 6 / Waiting for approval 2 / Stopped 1 facts, codes GSU7K2 (3 joined) and GSU9X4 (1 joined) with Stop -> confirm modal -> 'Code stopped', and Make a new code -> 'Code GSU5M8 created'."),
    ('office-hours', ST + '649-office-hours-sheet.png', 'New',
     "Built from the Book's row 649 and design detail: Office hours nav, Tue & Thu · 2:00 – 4:00 PM · Room 14, Computer Science block, booked slots 2:00 · Ibrahim M. (Cancel -> 'Booking cancelled'), 2:15 · Chidi O., 2:30 · open slot, and Change office hours -> 'Opening editor…'."),
    ('lect-answer', ST + '650-lect-answer-sheet.png', 'New',
     "Built from the Book's row 650 and design detail: Student question nav, the student's question card, a live editable answer, the Make answer public to the class toggle (on as drawn), the required-not-drawn 'Assign to a TA' row (the note's optional step, absent from the frame), Send answer -> 'Answer sent' and Mark closed -> 'Question closed'."),
    ('poll-new', ST + '651-poll-new-sheet.png', 'New',
     "Built from the Book's row 651 and design detail: New class poll, the question card, Scheduling 48% / Memory management 35% / File systems 17% rows, Start poll -> 'Poll is live' and End poll now -> 'Poll ended'. The row's required End door lives on class-poll, where the frame's End control opens this screen."),
    ('lect-mark-correct', ST + '652-lect-mark-correct-sheet.png', 'Rebuild',
     "Built to design p.652: CSC 301 · 2023 Q3 with Lecturer view sub, the Q3 stem card, Amina Bello's marked answer with the Lecturer verified Correct badge pinned first, two unmarked answers with Mark correct / Mark wrong, Mark wrong opening the one-line note sheet and sending 'Marked as wrong, with a note', Remove mark -> 'Mark removed', and the Files waiting for your approval · 3 row into lect-file-verify."),
    ('lect-file-verify', ST + '653-lect-file-verify-sheet.png', 'Rebuild',
     "Built to design p.653: Review file nav, the CSC 301 · Scheduling notes.pdf card with its preview plate, Your decision caption and Approve as correct (stamps the 280 ms check, 'Approved. The uploader is told.'), Ask for changes -> 'Note sent to the uploader', Reject -> 'File hidden until fixed'."),
    ('my-classes', ST + '654-my-classes-sheet.png', 'New',
     "Built from the Book's row 654 and design detail: My classes, '2 classes this semester', CSC 301 · Operating Systems 142 students · Thu 8:00 and CSC 205 · Data Structures 96 students · Tue 10:00 both into class-detail, and Upload a file to a class -> 'Choose a file…'."),
    ('announce-sent', ST + '655-announce-sent-sheet.png', 'New',
     "Built from the Book's row 655 and design detail: Sent announcements, '3 sent this month', Test moved to Monday (Read by 96 of 142 · 2h) and Lab 3 is posted (Read by 130 of 142 · 3d) both into office-readcounts, and New announcement into office-post. The row's notes name Edit / Delete / Attach on an opened announcement; the frame draws no such control and the door opens read counts, so those three are an open question for Igwee."),
    ('notice-audience', ST + '656-notice-audience-sheet.png', 'New',
     "Built from the Book's row 656 and design detail: Who gets it, Faculty of Science · 300L — Reaches about 1,240 students, Faculty (Science) / Level (300L) / Expires (20 Mar) rows each opening a chip sheet, the Preview quote, and Send into my-submissions."),
    ('office-request-open', ST + '657-office-request-open-sheet.png', 'New',
     "Built from the Book's row 657 and design detail: Request #2041 with the Open badge in the card, Hostel key replacement · From Ibrahim Musa · 2 days ago, the message quote, the gold Internal note, a collapsible History section (named in the row's description, not drawn in the frame), and Reply -> 'Reply sent', Assign -> 'Assigned to Mr. Bala', Close -> 'Marked resolved'."),
    ('lostfound-admin', ST + '658-lostfound-admin-sheet.png', 'New',
     "Built from the Book's row 658 and design detail: Lost and found, '4 items waiting', Black backpack · Library 2F and Infinix phone each with Give back (asks for the claimant's ID, 'Marked returned'), Library hours row opening a hours sheet, and Add a found item -> 'Opening camera…' with a description sheet. Package/Smartphone become Briefcase/Phone icons."),
    ('mgmt-survey', ST + '659-mgmt-survey-sheet.png', 'New',
     "Built from the Book's row 659 and design detail: Survey results, the Closed · 2,104 responses badge, 'How do you find hostel water supply?' · Sent to 6,000 hostel students, Poor 52% / Okay 31% / Good 17% bars that draw once (Quiet, 320 ms, reduced twin jumps), and New survey -> 'Opening builder…'."),
    ('mgmt-concern', ST + '660-mgmt-concern-sheet.png', 'New',
     "Built from the Book's row 660 and design detail: Concern, Rising badge, Hostel water supply · 312 mentions this week · +48% vs last week, Mostly from Hostel B, C / Assigned to Works Dept rows, the indigo privacy note, Assign to an office -> 'Assigned', Mark addressed -> 'Marked addressed'."),
    ('emergency-compose', ST + '661-emergency-compose-sheet.png', 'New',
     "Built from the Book's row 661 and design detail: Emergency message with the red Needs a second person badge, the message card, the three steps (Written by you, Confirmed by Registrar, Sent to 24,310 people), Ask Registrar to confirm -> 'Confirmation requested' and Send 'All clear' -> 'All clear sent'. Still motion tier: opacity only, 180 ms."),
    ('mod-report-open', ST + '662-mod-report-open-sheet.png', 'New',
     "Built from the Book's row 662 and design detail: Report #8841 with the gold Needs a vote badge, Bullying or harassment · Anonymous post · Science · 1h, the reported content quote, Author hidden (anonymous) / Reports 3 / Votes so far rows, Remove + strike, Remove and Dismiss (each records the Book's own vote toast once). Still motion tier, 180 ms."),
    ('lect-ask', ST + '663-lect-ask-sheet.png', 'New',
     "Built from the Book's row 663 and design detail: Dr. Abdullahi nav and the 520 px Ask Dr. Abdullahi sheet with the typed question, the 'usually replies within a day' line, Send question into profile-lecturer and Book office hours instead into office-hours."),
    ('office-post', ST + '664-office-post-sheet.png', 'Rebuild',
     "Built to design p.664 (Keyboard state): Cancel / Announcement / Publish, the To (CSC 301 · 128 students), Title (Lecture moved to LT3) and focused Message fields, then Pin to top, Attach file and Send push rows with the toggles as drawn. Pin, Attach and Send push open notice-audience per the wiring table; Publish lands on office-readcounts."),
    ('notice-create', ST + '665-notice-create-sheet.png', 'Rebuild',
     "Built to design p.665: New notice, the Title / Send to / Expires fields with the drawn values, Send a push notification on and Pin to top of Campus off, and Send notice into notice-detail. Send to and Expires open notice-audience as the required doors name."),
    ('office-readcounts', ST + '666-office-readcounts-sheet.png', 'Rebuild',
     "Built to design p.666: Lecture moved to LT3 nav, the 92 / 128 read count with 72% (count and bar tick once, capped at 320 ms), the Nudge 36 unread tint button -> 'Nudge sent', and the UNREAD group with Sani Garba / Blessing Eze rows, each nudging."),
    ('class-poll', ST + '667-class-poll-sheet.png', 'Rebuild',
     "Built to design p.667: Live poll with the Live badge, the question, Yes, clear 61% / Somewhat 28% / Please re-explain 11% bars that fill once with the responder count ticking to 86 of 128, plus the required-not-drawn End poll control that opens poll-new."),
]

PO = '/comparison/design-vs-app/post/app/'
PS = '/comparison/design-vs-app/post/sheet/'

CURATED += [
    ("comments-sheet", PS + "115-comments-sheet-sheet.png", "New",
     "The spine of the Chapter 05 comments flow: an Instagram-style half sheet pinned to the bottom of the phone, drawn over the post so context is never lost, with the drag handle, the comment count title, the comment list (newest first) and the composer at the foot. Every comment row shows the author, the design's relative stamp, the body, Reply / View N replies and a heart with its count. Built to design p.115 at 375 and 320, light and dark, behind the `confessions` switch (on at launch). The comment read/write path runs on the local mock double only: `list_post_replies`, `submit_post_reply` and `toggle_post_reply_like` are the live RPCs, and the edit/delete/report/block contracts exist in the double alone (see the chapter README). Open: the design prints '84 comments' and '1.2k' reactions as illustrative counts; the app prints the fixture's real counts (5 comments, 5 likes), because a running app does not invent numbers. Motion (Standard tier, max 480 ms): the sheet enters on SP.smooth over DUR.calm with a scrim 0 to 0.35, every row takes a press; reduced-motion twin is a 140 ms cross-fade. Door `?post=<id>&ch05=sheet`."),
    ("comment-typing", PS + "116-comment-typing-sheet.png", "New",
     "The replying composer: the shell top bar is hidden, so only the sheet's header shows — the back chevron and the word 'Post' in the design's green at the left and 'Comments' centred in ink — with the post's own comment context above a context chip ('Replying to Sani') with a cancel, the draft 'Mass Comm forever' in the field, and the green send arrow that only enables once text exists. Built to design p.116. The design draws an emoji quick-bar above a system keyboard; the harness runs headless so the keyboard is not drawn (logged in the chapter README) — the composer and context chip are the captured surface. The send is optimistic (the reply inserts at once, then the server confirms and the list reloads); a failed send keeps the draft and shows a silent retry. Behind the `confessions` switch (on at launch), mock-only write path. Motion: push + press; new replies slide from the keyboard edge (height 0 to auto, 240 ms) and a tint fade (1200 ms); reduced-motion twin keeps the fades and drops the travel. Door `?post=<id>&ch05=typing`."),
    ("comment-thread", PS + "117-comment-thread-sheet.png", "New",
     "Threaded replies one level deep: Sani's comment ('Congratulations Amina!! Mass Comm we move', 12m) is pinned on top and three replies sit indented beneath it — Amina 8m 'Thank you Sani see you at the party', Zainab 8m 'Wait is there a party??', Sani 8m 'Saturday, Faculty hall. DM me' — the design's people, count and text. The shell top bar is hidden, so only the sheet's header shows — the back chevron and the word 'Post' in the design's green at the left and 'Replies' centred in ink, as the plate draws. Built to design p.117. The motion doc carries no interaction notes for this screen, so it is a plain push with no invented motion. Behind the `confessions` switch (on at launch). Door `?post=<id>&ch05=thread`."),
    ("comment-menu-other", PS + "118-comment-menu-other-sheet.png", "New",
     "The menu on someone else's comment: Reply, Copy text, Report and Block Sani, the rows sitting directly on the sheet and divided by full-width hairlines as the plate draws, each action's icon a filled rounded-square tile in its own colour with a white glyph (Reply green, Copy blue, Report orange, Block red). The title 'Comment' is centred above the rows. A skeleton comment list sits behind the menu, matching the design. Built to design p.118. The gesture is tracked 1:1 with the finger, released on SP.smooth, then the menu sheet. Behind the `confessions` switch (on at launch). Report and Block are mock-only contracts in the double (no live RPC); the captures run against the local mock. Door `?post=<id>&ch05=menu-other`."),
    ("comment-menu-own", PS + "119-comment-menu-own-sheet.png", "New",
     "The menu on your own comment: Edit ('Available for 15 minutes'), Copy text and Delete, the rows sitting directly on the sheet and divided by full-width hairlines as the plate draws, each action's icon a filled rounded-square tile in its own colour with a white glyph (Edit green, Copy blue, Delete red). The title 'Your comment' is centred above the rows, with a skeleton comment list behind. Built to design p.119. Edit loads the comment into the composer with an 'Edited' label after; Delete opens the confirm (row 120). The edit and delete contracts are mock-only in the double (no live RPC). Behind the `confessions` switch (on at launch). Motion: gesture tracked 1:1, release on SP.smooth, then the menu sheet. Door `?post=<id>&ch05=menu-own`."),
    ("post-delete-comment", PS + "120-post-delete-comment-sheet.png", "New",
     "One question, one tap: 'Delete comment?' with 'Replies under it will be removed too.' and a compact alert with Cancel (green text) and Delete (red text) side by side, split by a vertical rule — plain text buttons with no outer pill border, just a hairline under the message and between the buttons. A skeleton comment list sits behind the alert. Built to design p.120. Deleting removes the comment and its replies and toasts 'Comment deleted' back to the sheet; Cancel returns. The delete contract is mock-only in the double (no live RPC). Behind the `confessions` switch (on at launch). Motion: the confirm modal enters on the pack's modal recipe and the toast follows; reduced-motion twin is a fade. Door `?post=<id>&ch05=delete`."),
    ("comments-empty", PS + "121-comments-empty-sheet.png", "New",
     "The first-comment state of the sheet: no header, 'No comments yet' with 'Be the first to say something.' and a Write a comment button that opens the composer. Built to design p.121. The design draws Empty and Error on one panel; the one-state-per-screen rule splits them into two captures, so this row's sheet shows the Empty state and a second capture, `121-comments-error-sheet.png`, shows the failed-load state (see the chapter README for the pair). Behind the `confessions` switch (on at launch). Motion: state-swap fade + press; the Empty icon loop stops after 20 s. Door `?post=<id>&ch05=empty`."),
]

CURATED += [
    ("report-details", PS + "112-report-details.png", "New",
     "Report · add details: after choosing a reason the student adds optional context before sending. Back chevron and the title 'Report', then 'Anything else we should know?' with 'Optional. Reports are confidential.' above a Details textarea ('Tell us what happened') and a green 'Send report' button. Built to design p.112 at 375 and 320, light and dark, behind the confessions switch (on at launch). Nothing in the app did this before; the screen is new, wired through the ?ch05=report-details door. The send is a local toast ('Report sent') — no live RPC exists for reporting a post, so the double is the only contract and the README logs it. Self-harm reasons skip this screen and go straight to 'Get help now' per the design's own note. Door ?post=<id>&ch05=report-details."),
    ("post-detail", PS + "113-post-detail.png", "Rebuild",
     "The full post detail: back chevron ('Home') and title 'Post' with a more button in the nav bar, then the author row (avatar with a green ring, name with a verified mark, department · level · relative time, Connected pill), the post text, the photo, the reactions summary ('Sani and 1,199 others reacted') and the engagement bar (heart 1.2k, comment count, repost 31, share, bookmark). Below that, 'Top comments' with two comments drawn from the mock replies. Built to design p.113 at 375 and 320, light and dark, behind the confessions switch. The app already had a post screen; this rebuild re-shapes it to the design's layout — the engagement summary, the reaction faces row and the top-comments section are new. The reaction count and like count are the design's illustrative figures (1.2k, 1,199); the comment list uses the mock's real replies. Door ?post=<id>&ch05=post-detail."),
    ("photo-fullscreen", PS + "114-photo-fullscreen.png", "New",
     "Photo full screen: always dark, a black canvas with the photo centred, a top bar with a close button, the '2 / 3' counter and a save button, and pagination dots at the bottom (the middle dot wider and white). Built to design p.114 at 375 and 320, light and dark — the design says this screen is always dark, so both themes capture the same dark surface. The save button toasts 'Saved to your phone' per the design's corrected note (D-005). The photo viewer replaces the existing HeroZoomViewer for this door. Door ?post=<id>&ch05=photo-fullscreen."),
    ("compose-suggest", PS + "124-compose-suggest.png", "New",
     "Composer · @mentions and #topics: Cancel / 'New post' / Post in the nav bar, the avatar and the draft text 'Shout out to @ha' with the cursor, and a suggestion list sitting above the keyboard showing people with their @handle and Connected status. Built to design p.124 at 375 and 320, light and dark, behind the confessions switch. The design says tapping a person inserts the @handle in green and tapping a topic inserts #topic; the suggestion list shows people (connections first) as the design's own note specifies. Close with Esc / tapping outside. Nothing in the app did this before; the screen is new. Door ?post=<id>&ch05=compose-suggest."),
    ("link-preview", PS + "125-link-preview.png", "New",
     "Links · preview inside a post: the post card with the author row, the post text, and a clean link preview card (image, domain in small caps, title in semibold) that taps through to the leaving-app sheet. Built to design p.125 at 375 and 320, light and dark, behind the confessions switch. The engagement bar shows the design's illustrative counts (73 likes, 18 comments, 9 shares). Nothing in the app rendered a link preview before; the card is new. The reported-link red warning is a design note not drawn in this state (the plate shows the clean preview). Door ?post=<id>&ch05=link-preview."),
    ("leaving-app", PS + "126-leaving-app.png", "New",
     "Links · leaving GSU Connect: a bottom sheet with an external-link icon in a round fill, 'You're leaving GSU Connect', the real address 'tetfund.gov.ng/scholarship-2026', and two buttons — green 'Open link' (toasts 'Opening link…') and plain 'Cancel'. Built to design p.126 at 375 and 320, light and dark, behind the confessions switch. This is the only interruption before an outside link. The sheet overlays the post; the way in is tapping the link preview card (row 125). Door ?post=<id>&ch05=leaving-app."),
    ("reactions-list", PS + "127-reactions-list.png", "New",
     "Who reacted: a bottom sheet with the title '1.2k reactions', a row of segmented chips (All 1.2k, ❤️ 812, 🔥 264, 😂 98, 👏 32) and a list of people, each with an avatar carrying a reaction emoji, name, department and a Connect / Connected button. Built to design p.127 at 375 and 320, light and dark, behind the confessions switch. The segmented chips switch the list by reaction type; the Connect button toggles inline. The way in is tapping the reactions summary on the post detail (row 113). Nothing in the app did this before; the sheet is new. Door ?post=<id>&ch05=reactions-list."),
    ("post-edit", PS + "128-post-edit.png", "Rebuild",
     "Edit post: Cancel / 'Edit post' / Done in the nav bar, a photo thumbnail with the editable caption ('Faculty Week day 1 and the energy is unmatched 🔥 #FacultyWeek') with a cursor, and a note 'You can edit this post for 22 more hours.' Built to design p.128 at 375 and 320, light and dark, behind the confessions switch. The design says caption, tags and audience are editable for 24 hours and an 'Edited' label appears afterwards; photos can't be swapped. The app already had an edit path; this rebuild shapes it to the design's layout. The Done button toasts 'Post updated' and closes. Door ?post=<id>&ch05=post-edit."),
]

CURATED += [
    ("post-delete-confirm", PS + "98-post-delete-confirm.png", "New",
     "Delete post · confirm: a dimmed post behind a centred alert card — 'Delete this post?' with 'It will be removed for everyone. You can restore it from Recently deleted for 30 days.' and three stacked buttons: Archive instead (green text), Delete (red text, bold) and Cancel (green text). Built to design p.98 at 375 and 320, light and dark, behind the confessions switch. The alert card matches the design's alert recipe (rounded card, hairline dividers between buttons, danger action in red). The Archive and Delete actions navigate to their own doors (rows 100 and 99 respectively); Cancel returns to the post. Nothing in the app did this before; the screen is new, wired through the ?ch05=post-delete-confirm door. Door ?post=<id>&ch05=post-delete-confirm."),
    ("post-recently-deleted", PS + "99-post-recently-deleted.png", "New",
     "Recently deleted: back chevron ('Settings') and title 'Recently deleted', a subtitle ('Posts are kept here for 30 days, then deleted for good. Only you can see this.'), then two deleted-post cards, each with a photo thumbnail, the post title, the countdown ('26 days left', '11 days left') and a green Restore button. Built to design p.99 at 375 and 320, light and dark, behind the confessions switch. The cards use the design's fill surface with the photo at 64×64 rounded. Restore toasts 'Post restored' per the design's note; the 30-day auto-delete is a design note not drawn on the screen. Nothing in the app did this before; the screen is new. Door ?post=<id>&ch05=post-recently-deleted."),
    ("post-archived", PS + "100-post-archived.png", "New",
     "Archived posts: back chevron ('Profile') and title 'Archive', a subtitle ('Only you can see these posts.'), a 3-column grid of four archived post photos (aspect-square, 2px gaps), and a green 'Put 1 selected back on my profile' button at the foot. Built to design p.100 at 375 and 320, light and dark, behind the confessions switch. The grid matches the design's 3-col layout with the same gap. The Unarchive action returns the post to its original place on the profile per the design's note. Nothing in the app did this before; the screen is new. Door ?post=<id>&ch05=post-archived."),
    ("post-held", PS + "122-post-held.png", "New",
     "Post held for review: back chevron and title 'Your post', a gold-tinted alert card with an hourglass icon and 'Waiting for a quick check' in gold-ink, the explanation ('Posts that mention a person by name are checked before they go live. This usually takes a few minutes.'), a dimmed held-post preview card, and a footer with two buttons: 'Edit post' (fill surface) and 'Why was this held?' (green text). Built to design p.122 at 375 and 320, light and dark, behind the confessions switch. The gold alert matches the design's gold/10 tint with gold/50 border. The dimmed preview card uses opacity-70 per the design. The 'Cleared → push' notification is a design note not drawn on the screen. Nothing in the app did this before; the screen is new. Door ?post=<id>&ch05=post-held."),
    ("post-removed", PS + "123-post-removed.png", "New",
     "Post removed · reason, strike and appeal: back chevron ('Notifications') and title 'Post removed', a card with 'What was removed' (uppercase, with a shield-alert icon), the removed quote, 'Rule' (uppercase) with 'Bullying or harassment' and its description ('It targeted a named student.'), a strike row ('Strike 1 of 3', 'Ends on 12 Mar 2027', with a warning icon and a chevron), and a footer with 'Appeal this decision' (green fill) and 'Read the guidelines' (green text with a book icon). Built to design p.123 at 375 and 320, light and dark, behind the confessions switch. The design draws the removed quote in italic; the project's type-usage guardrail (Rule R2) bans italic in UI copy, so the quote is rendered in regular weight — logged as a departure. The Appeal and Read guidelines buttons navigate to their own screens per the design's notes. Nothing in the app did this before; the screen is new. Door ?post=<id>&ch05=post-removed."),
]


CUR = {d: (a, v, n) for d, a, v, n in CURATED}
EXTRA_SHEETS = {
    # A row whose panel draws more than one state gets one sheet per state, in this order.
    'post-cards': [
        ('89-deal-page-sheet.png',
         'Design p.626 \u2014 the page the p.89 tile opens, and the second sheet of this row.  Built at both '
         'widths and both themes from the same read: the digits are the number public.deal_code returned '
         '(the step fetches the RPC itself and compares, screen "4821 3907" against rpc "4821 3907"), the '
         'countdown is the expiry that call wrote and falls one per second, and the code does not change '
         'inside its own window \u2014 in one run it turned over at 0:01 to 0:59, which is the rule, not a bug.  '
         'Valid-until reads "Valid until Friday, 8 PM" and Directions reads "Behind the Main Gate \u00b7 4 min '
         'walk" off the row\u2019s own columns.  The digits are 15.331:1 on the white tile in light, 14.108:1 in '
         'dark.  Report opens in place with the five reasons the schema allows and the screen confirms the '
         'write itself (POST 200, "Reported. A moderator will look at this deal.").  Two things the plate '
         'draws are missing here and said so in the note: the bookmark, and the partner\u2019s own '
         'photograph \u2014 the hero is the harness image.'),
    ],
    'post-voice-text': [
        ('88-voice-play-sheet.png',
         'Design p.88 and the same band after the tap: played to its head at 12.5 seconds, 20 of the '
         '30 bars coloured and 10 still grey, the disc turned to pause, and the speed chip back on 1x '
         'after the step cycled 1x to 1.5x to 2x to 1x and read the element\u2019s own playbackRate '
         'at each stop.'),
        ('88-voice-masked-sheet.png',
         'Design p.88 and the anonymous half of the row: the band on the Whisper card in its on-indigo '
         'tone, wearing the tag the signed card above it does not get, with the big-type colour card '
         'below.  The tag\u2019s own text measures 9.649:1 off these pixels.'),
        ('88-voice-open-sheet.png',
         'Design p.88 and the colour card\u2019s one interaction: the whole card is the button, and the '
         'tap lands on the post detail, whose reply composer the step looks for before it will pass.'),
    ],
    'post-states': [
        ('/comparison/design-vs-app/post/sheet/101-post-comments-off.png',
         'Design p.101 and the comments-off state of the row: the same post surface with the comment box '
         'replaced by a fill-surface line and a message-off icon — “Comments are turned off for this '
         'post”. The message-off icon is a new glyph added to the icon set for this screen. '
         'Door ?post=<id>&ch05=post-comments-off.'),
        ('/comparison/design-vs-app/post/sheet/101-post-edited.png',
         'Design p.101 and the edited state of the row: the same post surface with the “Edited” label '
         'appearing in the author meta line (“Computer Science · 5h · Edited”). The design note says '
         'tapping shows “Edited 12 min ago”; the label on the meta line is the drawn state, the '
         'tap-to-expand time is a design note not drawn on the screen. Door ?post=<id>&ch05=post-edited.'),
    ],
}

SHEET_CAPTION['post-video'] = ('Chapter 04 \u00b7 87 \u2014 the video post as the panel draws it: '
  'a poster with a play button, zero bytes of clip before the tap, and the disc sampled off the '
  'painted card at 18.56:1.')
SHEET_CAPTION['post-cards'] = ('Chapter 04 \u00b7 89 \u2014 the deal tile of the five-card family, shot against the panel\u2019s p.89 at 375 and 320 in both themes: 52 px tag tile at radius 16 in rgb(255,149,0), a 16 px semibold title, the word Sponsored first on the 13 px line, one 32 px pill, and one button for the whole card.  The deal behind it is real data \u2014 migration 20261349 \u2014 and the page it opens is the next sheet.')
SHEET_CAPTION['post-voice-text'] = ('Chapter 04 \u00b7 88 \u2014 the two looks the panel gives a post: a waveform band that costs 0 bytes until it is tapped, and a big-type colour card whose own name is stored on the post.  Four sheets follow: at rest, played to the head, the anonymous band with its Voice masked tag, and the post detail the colour card opens.')

SHEET_CAPTION['post-delete-confirm'] = ('Chapter 05 \u00b7 98 \u2014 the delete confirm the design draws: the promise, Archive instead beside the red Delete, and Cancel.')
SHEET_CAPTION['post-recently-deleted'] = ('Chapter 05 \u00b7 99 \u2014 Settings \u00b7 Recently deleted: the 30-day countdown and the Restore that puts the post back.')
SHEET_CAPTION['post-archived'] = ('Chapter 05 \u00b7 100 \u2014 Archive: the 3-col grid of archived posts and the Put back button.')
SHEET_CAPTION['post-states'] = ('Chapter 05 \u00b7 101 \u2014 three states of one post surface, each on its own sheet: pinned, comments off, and edited.')
SHEET_CAPTION['post-held'] = ('Chapter 05 \u00b7 122 \u2014 Post held for review: the gold wait banner, the dimmed preview, and the Edit / Why footer.')
SHEET_CAPTION['post-removed'] = ('Chapter 05 \u00b7 123 \u2014 Post removed: what was removed, the rule, the strike, and the Appeal button.')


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
        sheet = bool(aid and aid.startswith('/') and (aid.endswith('-sheet.png') or EXTRA_SHEETS.get(scr['id'])))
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
              f'<figcaption>{esc(sheet_caption(scr))}</figcaption></figure>'
              + ''.join(
                  f'<figure class="sheet"><img src="{ROOT}{(name if name.startswith("/") else S4 + name)}">'
                  f'<figcaption>{esc(cap)}</figcaption></figure>'
                  for name, cap in EXTRA_SHEETS.get(scr['id'], [])
                  if os.path.exists(f'{ROOT}{(name if name.startswith("/") else S4 + name)}')
              )
              + '</section>')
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
<tr><td>Deal cards (89)</td><td>Five tiles in one family: event, notice, deal, item, file.</td><td>Built the deal one, with the schema it needs (20261349). The other four are the passes of p.435, p.355, p.401 and p.365.</td></tr>
<tr><td>Deal detail (626) / Save</td><td>A bookmark on the hero, "Save → Saved deals".</td><td>No bookmark. saved_posts.post_id references confessions, so a deal cannot be saved there, and a button that saves nothing is the empty shell this chapter keeps refusing.</td></tr>
<tr><td>Deal detail (626) / Sponsored badge</td><td>rgb(245,163,0) type on rgb(245,163,0) at 20% — 1.78:1 at 11 px.</td><td>The app’s own gold pair, --gold-ink on --gold-soft: 6.274:1 light, 10.653:1 dark. Same hue, readable ink; tokens.css already says of gold "fill, never body text".</td></tr>
<tr><td>Deal detail (626) / Directions</td><td>Opens the Campus map, sub-line "Behind the Main Gate · 4 min walk".</td><td>Opens the phone’s map at the partner’s maps_url. The app has no campus map, and the walk time is distance_m over a city walking speed, not a route.</td></tr>
<tr><td>Deal detail (626) / code</td><td>"Show at counter → code refreshes every 60 s."</td><td>The 60 s is a server window, not a client timer: deal_code hands back the code it already issued until its own expiry, so the digits never turn over while the caterer is reading them.</td></tr>
<tr><td>Deal detail (626) / Share</td><td>"Share → Share sheet."</td><td>The device sheet, with the app’s own address: nothing routes to a deal, so a URL naming one would be a promise the app cannot keep.</td></tr>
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



# Chapter 19 · Admin & Management Console (The Door Book rows 569–624, 56 screens).
# Every row opens through the app's own `?admin19=<id>` door, signed in as the local
# double's founder persona. Screens run on local state: no Chapter 19 tables exist yet.
AD = '/comparison/design-vs-app/admin/app/'
CURATED += [
    ("admin-dashboard", AD + "569-admin-dashboard-sheet.png", "New",
     "Built to design p.569 (Admin · dashboard): Founder/admin console, phone-friendly (and mirrored on the web console). Four live numbers, then every tool grouped by job: People, Safety, Business, Content and Platform. Faculty, department and school admins see only the tiles for their own area. Number tiles → the list behind them. Every tile opens its tool; role decides which tiles exist. Red badges = needs a human today. Web console (desktop) shows the same tiles as a sidebar. Signed in as the founder persona; the frame's FOUNDER badge is drawn."),
    ("admin-users", AD + "570-admin-users-sheet.png", "Rebuild",
     "Built to design p.570 (Admin · Users): Search every account by name, matric or phone. Filter by role or status. Tap a person for the full record. Search bar and filters (Role · Status · Department). Row → User record."),
    ("admin-user-detail", AD + "571-admin-user-detail-sheet.png", "New",
     "Built to design p.571 (Admin · User record): Everything about one person: identity, role, strikes, devices, recent reports. Actions are grouped and every action asks for a reason that goes into the audit log. Change role → Roles picker. Reset password → email link. Suspend → confirm with reason + duration. End account → destructive confirm + 2-step."),
    ("admin-user-actions", AD + "572-admin-user-actions-sheet.png", "New",
     "Built to design p.572 (Admin · suspend, end account and change level): Suspend and End account each ask for a reason and a confirmation; changing department or level logs who did it. ‘Reset sent’ and ‘nobody found’ states are included. Suspend → reason + confirm. End account → reason + typed confirmation. Reset password → toast ‘Reset sent’."),
    ("admin-grant-access", AD + "573-admin-grant-access-sheet.png", "New",
     "Built to design p.573 (Admin · give extra access for a time and take it back): Give a person a role for 1 day to 90 days; the list shows who has it and when it ends; Take back is one tap. Give access → role + end date. Take back → immediately. Expires automatically."),
    ("admin-scoped", AD + "574-admin-scoped-sheet.png", "New",
     "Built to design p.574 (Faculty, department and school admins · what a smaller admin sees): A faculty admin sees only their faculty’s users, approvals, reports and library; the dashboard says so at the top. Scope chip → shows the limit. Cannot open Flags, Security or Billing."),
    ("admin-dept-open", AD + "575-admin-dept-open-sheet.png", "New",
     "Built to design p.575 (Admin · open, add, edit or close a department or course): A department page lists its courses and lecturers; add, edit or close each. Closing keeps history but stops new sign-ups. Add course → form. Close department → confirm. Changes are logged."),
    ("admin-roles", AD + "576-admin-roles-sheet.png", "Rebuild",
     "Built to design p.576 (Admin · Roles & access): A readable permissions matrix. Smaller admins (faculty, department, school) only ever see their own area. Temporary access can be given for a set time and then ends by itself. Tap a role → who has it, edit permissions. ‘Give access for a time’ → pick person, role and end date. Every change is audited."),
    ("admin-approvals", AD + "577-admin-approvals-sheet.png", "New",
     "Built to design p.577 (Admin · approvals queue): Newest first with invite-code trust signal. Approve, reject or request info with templates."),
    ("admin-signups", AD + "578-admin-signups-sheet.png", "New",
     "Built to design p.578 (Admin · sign-up list tools): The approvals list with the tools an admin needs at 2,000 sign-ups a week: search, sort, filter, a reminder email to people stuck at one step and a class invite link. Search → name, matric, email. Sort → Newest · Oldest · Waiting longest. Filter → sheet. Remind → Reminder email sheet. Class invite link → copy a link for a class rep to share."),
    ("admin-signup-filter", AD + "579-admin-signup-filter-sheet.png", "New",
     "Built to design p.579 (Admin · sign-up filters): Filters for the sign-up list. Applied filters show as chips and the count updates. Apply → List. Reset clears everything."),
    ("admin-signup-remind", AD + "580-admin-signup-remind-sheet.png", "New",
     "Built to design p.580 (Admin · reminder email): A reminder email to people who started sign-up and stopped. The preview shows exactly what they get; it is sent from the school’s address and can be sent once every 3 days per person. Send → ‘Reminder queued for 34 people’. Audience chooses the step people are stuck on. Opt-out link is always in the email."),
    ("admin-approval-detail", AD + "581-admin-approval-detail-sheet.png", "New",
     "Built to design p.581 (Admin · review account): Everything needed to decide in 10 seconds: ID check, department, invite source, duplicate warnings."),
    ("admin-reject-reasons", AD + "582-admin-reject-reasons-sheet.png", "New",
     "Built to design p.582 (Admin · refuse a sign-up or ask for more): ‘Reject’ and ‘Request more info’ open a reason sheet with ready-made reasons and a free text box. The text is exactly what the person sees on their Not approved screen. Pick a ready reason or write one. Send → the person gets Not approved (su-rejected) or More info asked (su-moreinfo). Reasons are saved as templates."),
    ("admin-proof-open", AD + "583-admin-proof-open-sheet.png", "New",
     "Built to design p.583 (Admin · open the proof, with signup list tools): Full-screen proof viewer with zoom and a match checklist (name, number, face). The list tools: search, sort, filter, send a reminder email, class invite link. Pinch to zoom. Match checklist → required before Approve. Reminder email → to waiting people."),
    ("admin-report-open", AD + "584-admin-report-open-sheet.png", "New",
     "Built to design p.584 (Admin · open one report, with hidden text and history): Shows the hidden text (‘tap to reveal’), the person’s history and strikes, and the actions: Dismiss, Remove, Remove + strike. Tap to reveal → logged. History → previous reports. Anonymous author → request path only from here."),
    ("admin-anon-second", AD + "585-admin-anon-second-sheet.png", "New",
     "Built to design p.585 (Admin · anonymous author check, second person’s side): The anonymous-author check starts from a report (not a tile). The second approver sees the reason and the report, and must approve or refuse; both are recorded in the audit log and the Terms say so. Approve → the first person sees the result. Refuse → request closed with a note. Every step logged."),
    ("admin-appeal-open", AD + "586-admin-appeal-open-sheet.png", "New",
     "Built to design p.586 (Admin · open an appeal and verification request): Opening an appeal shows the original decision and the person’s message; decide Uphold or Overturn. Verification requests show the vouches and ID. Overturn → removes the strike. Uphold → closes with a note. Verification → Approve or Refuse with reason."),
    ("admin-file-review", AD + "587-admin-file-review-sheet.png", "New",
     "Built to design p.587 (Admin · open a file or notice, approve or refuse): Preview of the uploaded file or notice with Approve, Refuse with reason, and ‘Remove’ for already published files. Approve → published. Refuse → reason sent to the uploader. Removed files show their reason to the owner."),
    ("admin-flags", AD + "588-admin-flags-sheet.png", "Rebuild",
     "Built to design p.588 (Admin · feature flags): Server-side switches for Marketplace, Ride share, Anonymous comments, Voice calls and more. Every flip is audited."),
    ("admin-flag-confirm", AD + "589-admin-flag-confirm-sheet.png", "Rebuild",
     "Built to design p.589 (Admin · switch a feature, confirm and reason): Switching any flag asks for a reason and shows what will happen to people using it. The change is logged. Switch → reason sheet. Confirm → flag changes, banner for people in the feature. Log → audit."),
    ("admin-partners", AD + "590-admin-partners-sheet.png", "Flag",
     "Built to design p.590 (Admin · Partners & ads): Where sponsored deals and new partner businesses are approved. Nothing reaches a student until a human approves it. Includes refunds for rejected deals. Row → Review a deal. Partners tab: business verification (CAC, shop photo). Billing tab: payments and refunds. Behind the partner_portal switch, off at launch."),
    ("admin-ad-review", AD + "591-admin-ad-review-sheet.png", "Flag",
     "Built to design p.591 (Admin · Review a deal): Moderator view of a partner’s deal exactly as students will see it, with a checklist and ready-made rejection reasons. Approve → goes live at the scheduled time. Reject → choose a reason; partner is refunded automatically. Ask for changes → message to partner. Behind the partner_portal switch, off at launch."),
    ("admin-library", AD + "592-admin-library-sheet.png", "New",
     "Built to design p.592 (Admin · Study Library review): Uploads waiting for review (auto-scanned first). Class reps can clear their own course; admins handle the rest. Open → preview file. Approve · Reject (copyright / wrong course / exam leak) · Mark lecturer-checked."),
    ("admin-content", AD + "593-admin-content-sheet.png", "New",
     "Built to design p.593 (Admin · Content studio): Someone has to write Clash, Daily Drop and Spotlight every day and week. This is that desk: a calendar of what’s scheduled, drafts, and a simple composer. Tabs: Clash · Daily Drop · Spotlight. + → composer with preview. Anything without content for tomorrow is flagged red at 6 PM."),
    ("studio-compose", AD + "594-studio-compose-sheet.png", "New",
     "Built to design p.594 (Admin · write a Clash question, a Drop or a Spotlight): The + on the content studio opens a composer per type: a Clash question with options, a Drop (trivia, puzzle or hot take) with the answer, a Spotlight with a name and a reason. Schedule it for a day. Type picker → Clash · Drop · Spotlight. Schedule → date and time. Preview → exactly what students see."),
    ("admin-partner-tabs", AD + "595-admin-partner-tabs-sheet.png", "New",
     "Built to design p.595 (Admin · partners tab, billing tab and the reasons for ‘Reject’ and ‘Ask for changes’): Partners list with status, a billing tab with invoices and payments, and the reason sheet used when a deal is refused or sent back. Reject → reason chips + note. Ask for changes → note to the partner. Billing → invoices."),
    ("admin-web", AD + "596-admin-web-sheet.png", "New",
     "Built to design p.596 (Admin and management on a computer): The plan calls this a web console. On a computer the same screens use a left sidebar, a table in the middle and a detail panel on the right; the phone version stays for approvals and emergencies. Sidebar = Admin tool list. Table rows open the detail panel. Keyboard shortcuts: / search, J K move, A approve."),
    ("support-open", AD + "597-support-open-sheet.png", "New",
     "Built to design p.597 (Admin · open one support message, answer, assign and close): A support thread with the person’s account details beside it, a reply box with saved replies, Assign and Close. Saved replies → insert. Assign → teammate. Close → asks for a tag."),
    ("admin-anon-reveal", AD + "598-admin-anon-reveal-sheet.png", "New",
     "Built to design p.598 (Admin · Anonymous author request): The honest version of the anonymity promise: nobody can browse who wrote anonymous posts. A reveal can be requested only for safety or legal reasons, needs a written reason, a second approver, is time-limited and is permanently recorded. The Terms and the ‘How anonymity works’ screen say exactly this. Request → reason is mandatory (threat, self-harm, legal order). Second approver gets a push; reveal only after both approve. The reveal is logged in the Audit log with both names. Students are told this rule in the Anonymous explainer."),
    ("admin-appeals", AD + "599-admin-appeals-sheet.png", "New",
     "Built to design p.599 (Admin · Appeals): Students who disagree with a removal, strike or rejection. A different moderator than the original decides. Row → original post + the student’s message. Uphold · Overturn · Ask for more info."),
    ("admin-departments", AD + "600-admin-departments-sheet.png", "Rebuild",
     "Built to design p.600 (Admin · Departments & courses): The single catalogue that feeds sign-up, ‘Fill my feed’, timetables and Study Library. Add, edit or retire a department or course. Faculty → departments → levels → courses. Retire hides it from new sign-ups but keeps history."),
    ("admin-groups", AD + "601-admin-groups-sheet.png", "Extend",
     "Built to design p.601 (Admin · groups): Every class group, club chat, hostel crew and student group in one list with size, last activity and open reports. Search, sort and filter. Group → Group admin page. Filter: Class · Club · Hostel · Student-made · Flagged. Sort: Most reports · Largest · Quiet."),
    ("admin-group-open", AD + "602-admin-group-open-sheet.png", "Extend",
     "Built to design p.602 (Admin · one group): Members, admins, recent reports and what an admin may do. Admins cannot read messages; they can lock, archive, remove a member or transfer ownership. Lock group → members can read but not post. Archive → hides the group. Remove member → Confirm. Transfer ownership → pick a member. All actions are written to the audit log."),
    ("admin-invites", AD + "603-admin-invites-sheet.png", "New",
     "Built to design p.603 (Admin · Invite codes): Class reps and ambassadors make codes; admins see who made what, how many are left and who joined. Stop a code instantly. Code → who joined. Stop code → confirm."),
    ("admin-support", AD + "604-admin-support-sheet.png", "New",
     "Built to design p.604 (Admin · Support inbox): Questions and bug reports from Help & feedback. Tagged by topic, assignable, with canned replies. Assign → teammate. Reply → canned answers. Bug → attaches device and version."),
    ("admin-health", AD + "605-admin-health-sheet.png", "New",
     "Built to design p.605 (Admin · App health): Crashes, slow screens and which app versions are in use. Includes the switches for maintenance mode and force-update. Crash row → stack summary. Force update below version → Update required screen. Maintenance mode → Maintenance screen for everyone."),
    ("admin-security", AD + "606-admin-security-sheet.png", "New",
     "Built to design p.606 (Admin · Two-step sign-in): Admins and management must use a second step. Shows the device they trust, active sessions and a way to sign out everywhere. Authenticator app or SMS code. Sessions → end one or all."),
    ("admin-twostep-signin", AD + "607-admin-twostep-signin-sheet.png", "New",
     "Built to design p.607 (Admin · typing the second step at sign-in): After the password admins type a 6-digit code (or a spare code). Three wrong codes lock the sign-in for 15 minutes. Code correct → Admin dashboard. Use a spare code → one-time code. Lost phone → contact the owner."),
    ("admin-moderation", AD + "608-admin-moderation-sheet.png", "New",
     "Built to design p.608 (Admin · moderation queue): Reported content with auto-filter score, context and one-tap actions. Anonymous authors are never shown."),
    ("admin-comments", AD + "609-admin-comments-sheet.png", "New",
     "Built to design p.609 (Admin · comment moderation queue): Comments flagged by people or the filter, across posts and anonymous gists. An admin never sees the author of an anonymous comment here. Comment → Comment page with context. Filters: Reported · Filter-flagged · Anonymous · Under appeal. Bulk: select several → Remove or Keep."),
    ("admin-comment-open", AD + "610-admin-comment-open-sheet.png", "New",
     "Built to design p.610 (Admin · one comment): The comment, the post it sits under and the reporter’s reason. Choose Keep, Hide, Remove or Remove and strike. Every choice asks for a reason and is saved to the audit log. Keep → closes the reports. Hide → collapsed with ‘Hidden by moderators’. Remove → the author is told which rule. Remove and strike → adds a strike (see Strikes). Escalate → second moderator."),
    ("admin-audit", AD + "611-admin-audit-sheet.png", "Extend",
     "Built to design p.611 (Admin · audit log): Immutable record of approvals, flag changes, blocks and password resets with actor and time."),
    ("admin-audit-detail", AD + "612-admin-audit-detail-sheet.png", "New",
     "Built to design p.612 (Admin · audit record details and filter): One audit row opened: who, what, when, from which device, the before/after values, and filters by person, action and date. Filter → person · action · date. Export → CSV (owners only)."),
    ("admin-data-requests", AD + "613-admin-data-requests-sheet.png", "New",
     "Built to design p.613 (Admin · data requests (download, delete, correct)): A queue for the legal side: download requests, deletions in their 30-day window, and correction requests, each with a due date so none is missed. Fulfil → generates the file. Deletion → shows days left. Due dates turn red when late."),
    ("admin-keywords", AD + "614-admin-keywords-sheet.png", "New",
     "Built to design p.614 (Admin · blocked words, names and links): Lists the safety filter uses for anonymous posts and comments: words, patterns, private names and link domains, with test box to see what would be stopped. Add word → active in minutes. Test box → shows the filter result. Changes logged."),
    ("admin-campaigns", AD + "615-admin-campaigns-sheet.png", "New",
     "Built to design p.615 (Admin · push campaigns and in-app announcements): Send a notification or an in-app banner to a group (all, level, department, hostel). Needs a second person for ‘all students’. Shows reach and opens. Audience → count. Schedule or send now. All students → needs approval."),
    ("admin-schools", AD + "616-admin-schools-sheet.png", "New",
     "Built to design p.616 (Admin · school settings (colours and name for the next school)): Everything that changes per school: name, short name, colours, logo, domain for staff email, departments. The next school (FUK Connect) is a copy of this page with new values. Colours → live preview. Domain → used to validate staff email. Duplicate school → new tenant."),
    ("mgmt-insights", AD + "617-mgmt-insights-sheet.png", "New",
     "Built to design p.617 (Management · sentiment insights): For VC office and deans: aggregate topics, volume and trends. Never identities. Anonymous authors are architecturally unreadable."),
    ("mgmt-attendance", AD + "618-mgmt-attendance-sheet.png", "New",
     "Built to design p.618 (Management · attendance trends): Aggregated attendance by faculty, level and week, for deans and the registry. Never names; a class under 10 students is hidden. Faculty / level chips → filter. Week bars → tap for that week. Lowest classes → class (name of course only). Export → CSV for the registry."),
    ("mgmt-channel", AD + "619-mgmt-channel-sheet.png", "New",
     "Built to design p.619 (Management · write to the official channel): Management and the Registrar post to the school-wide Official channel (read-only for students). A second approver is required for anything sent to everyone. Audience: Everyone · One faculty · One level. Push notification switch (default off). Send for approval → Sent. Preview shows the gold-ring card students see."),
    ("mgmt-channel-sent", AD + "620-mgmt-channel-sent-sheet.png", "New",
     "Built to design p.620 (Management · official post waiting for second approval): The post is saved and waits for the second approver. After approval it appears in the Official channel and in Notices with the office’s gold seal. View post → Official channel as students see it. Edit → back to the writer. Withdraw → cancels it."),
    ("mgmt-broadcast", AD + "621-mgmt-broadcast-sheet.png", "New",
     "Built to design p.621 (Management · emergency broadcast): Approved officials push an urgent notice that bypasses quiet hours. Two-person confirmation."),
    ("mod-home", AD + "622-mod-home-sheet.png", "New",
     "Built to design p.622 (Moderator home): Reports waiting for a vote. Moderators see the reported item but never anything about the author beyond what the decision needs. Two matching votes decide. Row → report with Remove / Dismiss / Remove + strike. What you can’t see: names behind anonymous posts."),
    ("lect-questions", AD + "623-lect-questions-sheet.png", "New",
     "Built to design p.623 (Lecturer · Student questions): The lecturer’s side of ‘Ask a question’ on a lecturer profile. Answer privately or turn an answer into an announcement for the whole class. Question → answer. Make public → posts as an announcement (anonymised)."),
    ("office-home", AD + "624-office-home-sheet.png", "New",
     "Built to design p.624 (Office home): The Registry/Bursary/ICT desk: its channel, requests and complaints from students, lost & found and opening-hours notices. Requests → answer or close. New notice → who gets it."),
]

# Chapter 18 · System States (The Door Book rows 546–568, 23 screens).
# Every row opens through the chapter's own `?state18=<id>` door. Rows are states of
# shipped app screens or shared reference sheets; system conditions are named in each note.
ST = '/comparison/design-vs-app/states/app/'
CURATED += [
    ("state-offline", ST + "546-state-offline-sheet.png", "New",
     "When nothing is cached: friendly message, retry and a list of things that still work offline. State of: Every screen while the device is offline (Pulse feed, Chats, Campus tools); nearest shipped state: States · dark and offline (41). Door `?state18=state-offline`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-error", ST + "547-state-error-sheet.png", "New",
     "Plain-language error with an error code for support. Never a raw server string. State of: Error boundary for every screen; shown when a screen cannot render its data. Door `?state18=state-error`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-slow", ST + "548-state-slow-sheet.png", "New",
     "Low-bandwidth mode: text first, images load on tap, with a calm banner. State of: Pulse home feed under low bandwidth (uses the real Campus tab bar). Door `?state18=state-slow`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-maintenance", ST + "549-state-maintenance-sheet.png", "New",
     "Scheduled maintenance with a clear end time. Read-only cached content stays available. State of: App-wide gate before sign-in and on every screen during scheduled maintenance. Door `?state18=state-maintenance`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-update", ST + "550-state-update-sheet.png", "New",
     "Hard-update screen for security fixes; soft prompt otherwise. State of: App-wide hard-update gate before sign-in; leads to row 563 `update-progress`. Door `?state18=state-update`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-blocked", ST + "551-state-blocked-sheet.png", "New",
     "Explains reason, duration and how to appeal, with respect. State of: Account gate after sign-in for a suspended account; appeal and guidelines live in Settings/legal. Door `?state18=state-blocked`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-ratelimit", ST + "552-state-ratelimit-sheet.png", "New",
     "Temporary lock with a live countdown after repeated failed sign-ins. State of: Sign-in screen after repeated failed attempts; Reset password goes to `forgot`. Door `?state18=state-ratelimit`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-camera-denied", ST + "553-state-camera-denied-sheet.png", "New",
     "Deep-links to Settings with a clear explanation instead of a dead end. State of: Create · moment camera permission gate; gallery fallback goes to `create-gallery`. Door `?state18=state-camera-denied`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-404", ST + "554-state-404-sheet.png", "New",
     "Deleted or private content shows a calm explanation. State of: Post detail when a post is deleted or private; Go to Home goes to `home-foryou`. Door `?state18=state-404`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-toasts", ST + "555-state-toasts-sheet.png", "New",
     "The full notification system: success, error, info, undo and in-app banners. State of: Shared toast and in-app banner system over every screen (reference sheet). Door `?state18=state-toasts`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-empty-saved", ST + "556-state-empty-saved-sheet.png", "New",
     "Humour-first empty states for saved, requests and search. Same illustration language everywhere. State of: Empty states for Saved, Requests, Moments and Clash (reference sheet, four app lists). Door `?state18=state-empty-saved`; local state; no launch feature switch (triggered by its system condition)."),
    ("state-skeleton-chat", ST + "557-state-skeleton-chat-sheet.png", "Rebuild",
     "Inbox skeleton while syncing: same row anatomy, shimmer only on text lines. State of: Chats tab loading skeleton (uses the real Campus tab bar as the frame draws it). Door `?state18=state-skeleton-chat`; local state; no launch feature switch (triggered by its system condition)."),
    ("lib-loading", ST + "558-lib-loading-sheet.png", "New",
     "Six skeleton shapes cover all 30 places in the app: feed card, person row, chat row, grid, notice row, settings list. Each place uses the one that matches its real content. State of: Shared loading skeletons for feed, person, chat, grid, notice and settings lists (reference sheet). Door `?state18=lib-loading`; local state; no launch feature switch (triggered by its system condition)."),
    ("lib-errors", ST + "559-lib-errors-sheet.png", "New",
     "Two shared looks (an inline error card and a thin offline banner) used in all 30 places, so we don’t draw them 30 times. Each place only supplies its own words. State of: Shared inline error card, offline strip, slow strip and back-online strip over any list (reference sheet). Door `?state18=lib-errors`; local state; no launch feature switch (triggered by its system condition)."),
    ("lib-forms", ST + "560-lib-forms-sheet.png", "New",
     "Every field has the same three looks: normal, focused, error (red ring and one sentence). Buttons show a spinner and the word ‘Signing in…’, never a frozen tap. State of: Shared form field states and working buttons on sign-in and settings forms (reference sheet). Door `?state18=lib-forms`; local state; no launch feature switch (triggered by its system condition)."),
    ("lib-confirms", ST + "561-lib-confirms-sheet.png", "New",
     "Nine confirm boxes in one place so the wording stays consistent: Disconnect, delete comment, remove device, leave group, end session, publish to everyone, switch a feature off, refuse a sign-up, suspend a user. State of: Shared confirm boxes opened by their own screens (reference sheet, overlay row). Door `?state18=lib-confirms`; local state; no launch feature switch (triggered by its system condition)."),
    ("lib-toasts", ST + "562-lib-toasts-sheet.png", "New",
     "The full list of toasts and banners: saved, copied, muted, reshared, deleted, sent, failed, updated, connection restored. Always an icon, one short line, 2.2 seconds. State of: Shared toast list with words and icons (reference sheet). Door `?state18=lib-toasts`; local state; no launch feature switch (triggered by its system condition)."),
    ("update-progress", ST + "563-update-progress-sheet.png", "New",
     "Android in-app updates: downloading with progress, ‘Restart to update’ when ready, and a failed state. iPhone says ‘Update in App Store’, not Play Store. State of: Update gate progress variant after row 550 (Android in-app update; iPhone says App Store). Door `?state18=update-progress`; local state; no launch feature switch (triggered by its system condition)."),
    ("feature-off", ST + "564-feature-off-sheet.png", "New",
     "When an admin turns a feature off mid-use the screen softens: ‘Rides is paused’, with a way back, and drafts are kept. State of: Feature screen when an admin switches that feature off mid-use; copy uses Rides, Back to Home closes. Door `?state18=feature-off`; local state; no launch feature switch (triggered by its system condition)."),
    ("lib-layouts", ST + "565-lib-layouts-sheet.png", "New",
     "The app is also a website. Under 360 px wide tabs shrink to icons; with the largest text size rows wrap; on tablets and computers the app becomes a three-column layout (nav · feed · detail). State of: Responsive layout reference for small phones, largest text, tablet and computer (reference sheet). Door `?state18=lib-layouts`; local state; no launch feature switch (triggered by its system condition)."),
    ("outside-emails", ST + "566-outside-emails-sheet.png", "New",
     "Every email the product sends, in one design: plain, green header, one button. Nine types: code, reset, approved, not approved, reminder, confirm staff email, confirm recovery email, data ready, ticket. State of: Product emails in one design (reference sheet; sent outside the app). Door `?state18=outside-emails`; local state; no launch feature switch (triggered by its system condition)."),
    ("outside-website", ST + "567-outside-website-sheet.png", "New",
     "Four web pages: the front page with Download buttons, the download page (App Store, Play Store, use on web), the delete-account help page, and a friendly 404. State of: Public website pages: front page, download, delete account, 404 (reference sheet; outside the app). Door `?state18=outside-website`; local state; no launch feature switch (triggered by its system condition)."),
    ("outside-safety-icons", ST + "568-outside-safety-icons-sheet.png", "New",
     "‘How GSU Connect keeps you safe’ without signing in, the new green app icon in light, dark and tinted, the Android opening screen, and five store screenshots. ‘from Kiluro’ appears on the opening screen and in About. State of: Public safety page, app icon, Android splash and store pictures (reference sheet; outside the app). Door `?state18=outside-safety-icons`; local state; no launch feature switch (triggered by its system condition)."),
]

# Chapter 17 · Settings & Safety (The Door Book rows 498–545, 39 screens).
# Every row opens through the chapter's own `?settings17=<id>` door. Rows are local
# state; the shipped Settings screens are extended rather than replaced.
SE = '/comparison/design-vs-app/settings17/app/'
CURATED += [
    ("settings-home", SE + "498-settings-home-sheet.png", "New",
     "Apple-style inset grouped list. Account at top, then privacy, notifications, appearance and help. State of: Shipped Settings screen; header Profile goes back, every row opens its own page, Sign out opens the confirm alert. Door `?settings17=settings-home`; no launch feature switch."),
    ("settings-account", SE + "499-settings-account-sheet.png", "Rebuild",
     "Matric/staff ID (read-only), recovery email, password and linked devices. Delete account at the bottom. State of: Account section of the shipped Settings screen; replaces the old Account security twin. Door `?settings17=settings-account`; no launch feature switch."),
    ("settings-devices", SE + "500-settings-devices-sheet.png", "New",
     "See each device, remove one (with a question first) or sign out everywhere. Change the recovery email with a code sent to the new address. State of: Account · devices list; remove and sign-out-everywhere controls, recovery email change. Door `?settings17=settings-devices`; no launch feature switch."),
    ("twostep-setup", SE + "501-twostep-setup-sheet.png", "New",
     "Optional for everyone, required for admins: scan a code with an authenticator app, type the first code, save 8 spare codes. At sign-in a code box appears after the password. State of: Account · optional two-step sign-in setup (required for admins by policy, not a launch flag). Door `?settings17=twostep-setup`; no launch feature switch."),
    ("data-saver-choices", SE + "502-data-saver-choices-sheet.png", "New",
     "Pickers for each row on Data saver: Auto-play (Wi-Fi only / Always / Never), Upload quality (Standard / High), Downloads (Wi-Fi only) and Storage used with Clear cache. State of: Data saver detail pickers (auto-play, upload quality, storage) behind Settings → Data saver. Door `?settings17=data-saver-choices`; no launch feature switch."),
    ("download-data-states", SE + "503-download-data-states-sheet.png", "Rebuild",
     "A request takes up to 24 hours. The page shows progress, then a download button valid for 7 days, and an email as well. State of: Download my data request/ready state behind Settings → Account. Door `?settings17=download-data-states`; no launch feature switch."),
    ("settings-privacy", SE + "504-settings-privacy-sheet.png", "New",
     "Private account, who can message, activity status and a clear anonymity explainer. State of: Privacy section; Still row (fades only). Includes the anonymity explainer, requests, blocked/muted, anonymous feed and App Lock links. Door `?settings17=settings-privacy`; no launch feature switch."),
    ("settings-applock", SE + "505-settings-applock-sheet.png", "New",
     "The answer to ‘why Face ID if I stay signed in?’. Signing in proves who you are once. App Lock protects the phone you are signed in on. It locks the app after the time you pick and re-checks Face ID before sensitive actions. State of: App Lock detail under Privacy; all rows local. Door `?settings17=settings-applock`; no launch feature switch."),
    ("settings-anon-feed", SE + "506-settings-anon-feed-sheet.png", "New",
     "Per-person control over how many anonymous posts appear in For You. Anonymous posts never appear in Connections. State of: Privacy · anonymous posts in For You sheet over the For You feed. Door `?settings17=settings-anon-feed`; no launch feature switch."),
    ("settings-notifs", SE + "507-settings-notifs-sheet.png", "New",
     "Built around messaging. Chats are never capped or delayed. The ‘3 a day’ limit only applies to low-priority nudges (reactions, streaks, Clash, Daily Drop). Class reminders, official notices and check-in alerts are always allowed. State of: Shipped Notification settings screen. Door `?settings17=settings-notifs`; no launch feature switch."),
    ("settings-notifs-chats", SE + "508-settings-notifs-chats-sheet.png", "New",
     "Per-conversation control for people who are in dozens of groups: All messages, Mentions only, or Muted (8 hours, 1 week, always). State of: Notification settings → per-chat list. Door `?settings17=settings-notifs-chats`; no launch feature switch."),
    ("settings-quiet", SE + "509-settings-quiet-sheet.png", "New",
     "Set the times and days, then choose who can still reach you. Messages from allowed people, calls and class check-in alerts break through; everything else waits. State of: Shipped Quiet hours screen. Door `?settings17=settings-quiet`; no launch feature switch."),
    ("settings-appearance", SE + "510-settings-appearance-sheet.png", "New",
     "System / Light / Dark, accent colour from the school pack, and text size preview. Large text is fully supported. State of: Shipped Appearance screen. Door `?settings17=settings-appearance`; no launch feature switch."),
    ("settings-visual", SE + "511-settings-visual-sheet.png", "New",
     "The three switches the plan and today’s app have: Sounds, High contrast, and Less see-through (solid instead of glass). The last one is protected by the project’s own accessibility rules and stays. State of: Appearance → Accessibility/visual switches (Less see-through, High contrast, Sounds, Haptics, Reduce motion). Less see-through is the protected accessibility option. Door `?settings17=settings-visual`; no launch feature switch."),
    ("settings-data", SE + "512-settings-data-sheet.png", "New",
     "Works on 3G: compress media, load photos on tap, auto-play only on Wi-Fi. Shows monthly data used. State of: Settings → Data saver summary. Door `?settings17=settings-data`; no launch feature switch."),
    ("settings-blocked", SE + "513-settings-blocked-sheet.png", "New",
     "Review and unblock. Blocked people are never notified. State of: Privacy → Blocked accounts; Still row. Unblock is local with a toast. Door `?settings17=settings-blocked`; no launch feature switch."),
    ("settings-muted", SE + "514-settings-muted-sheet.png", "New",
     "People can be muted from posts, Moments and profiles, but there was no list to undo it. Now there is. State of: Privacy → Muted accounts; Unmute local with toast. Door `?settings17=settings-muted`; no launch feature switch."),
    ("settings-download-data", SE + "515-settings-download-data-sheet.png", "New",
     "A copy of your posts, chats you are in, profile and settings as a ZIP. Prepared in the background; a notification says when it’s ready. State of: Account → Download my data request page. Door `?settings17=settings-download-data`; no launch feature switch."),
    ("settings-safety", SE + "516-settings-safety-sheet.png", "New",
     "Plain-language safety hub: how moderation works, report status, support lines and the monthly safety summary. State of: Safety center; Still row. Door `?settings17=settings-safety`; no launch feature switch."),
    ("moderation-how", SE + "517-moderation-how-sheet.png", "New",
     "Plain explanation: who reviews, how long it takes, what the outcomes are, and what a strike means. Links to My reports, My strikes and Licences. State of: Safety center → How moderation works; Still row. Door `?settings17=moderation-how`; no launch feature switch."),
    ("my-reports", SE + "518-my-reports-sheet.png", "New",
     "Every report I made with status: Received, Reviewed, Action taken or No action. Tap for the result and what to do next. State of: Safety center → My reports list; Still row. Row opens its result as a toast until the report detail screen exists. Door `?settings17=my-reports`; no launch feature switch."),
    ("my-strikes", SE + "519-my-strikes-sheet.png", "New",
     "Three strikes in 90 days suspend an account for 7 days. The page shows each strike, its reason, and the date it expires. State of: Moderation → My strikes; Still row. Door `?settings17=my-strikes`; no launch feature switch."),
    ("appeal-write", SE + "520-appeal-write-sheet.png", "New",
     "A text box (500 characters) and optional proof. After sending: ‘Under review’; the answer arrives as a notification with the outcome and, if upheld, the strike is removed. State of: Strike → Appeal writing page; Still row. Door `?settings17=appeal-write`; no launch feature switch."),
    ("verify-request", SE + "521-verify-request-sheet.png", "New",
     "The blue-tick path: pick a way (two vouches, class rep, ID), add proof, submit. Status shows Sent, then Verified or ‘Not yet’ with the reason and what to do. State of: Get verified → Verification request status (sent and refused); Still row. Door `?settings17=verify-request`; no launch feature switch."),
    ("account-correct", SE + "522-account-correct-sheet.png", "New",
     "‘Wrong?’ on the courses screen leads here. Name and matric need support proof; level and department can be corrected immediately and are logged. State of: Account → Correct my details (level, department, name with proof); saves are local. Door `?settings17=account-correct`; no launch feature switch."),
    ("settings-mistakes", SE + "523-settings-mistakes-sheet.png", "New",
     "Four small states that were missing: wrong current password and mismatch, ‘You haven’t blocked anyone’, an under-18 account with locked rows and why, and App Lock when Face ID fails or the phone has no biometrics. State of: Settings reference sheet for four small states: password errors, nobody blocked, under-18 locks, App Lock failures; Still row. Door `?settings17=settings-mistakes`; no launch feature switch."),
    ("get-help", SE + "524-get-help-sheet.png", "New",
     "Appears immediately when someone reports self-harm, searches for it, or taps ‘Support & counselling’. Warm tone, one-tap calls, no jargon. State of: Safety center / self-harm report → Get help now; calls and chat are toasts/links as the frame shows. Door `?settings17=get-help`; no launch feature switch."),
    ("settings-help", SE + "525-settings-help-sheet.png", "New",
     "Searchable help, contact support and report a bug with an automatic diagnostic attachment. State of: Help & feedback search landing. Door `?settings17=settings-help`; no launch feature switch."),
    ("help-rest", SE + "526-help-rest-sheet.png", "New",
     "A help answer page with ‘Was this useful?’, search results, a contact form with a screenshot option, a bug form with device info, and a ‘Sent’ confirmation. State of: Help → Contact support / answer form with diagnostic line; Still row. Door `?settings17=help-rest`; no launch feature switch."),
    ("settings-about", SE + "527-settings-about-sheet.png", "Rebuild",
     "Version, legal, and a visible ‘Not affiliated with GSU’ line with the four-point independence promise. State of: Shipped About twin, rebuilt with the independence promise. Door `?settings17=settings-about`; no launch feature switch."),
    ("terms-page", SE + "528-terms-page-sheet.png", "New",
     "The reading page opened from sign-up, Safety, About and Account paused. A table of contents sheet, readable type and a ‘Last updated’ date. The Terms state the anonymous-author rule exactly as the Admin reveal screen implements it. State of: Terms, Privacy & Guidelines reading page with contents sheet; Still row. Door `?settings17=terms-page`; no launch feature switch."),
    ("signout-alert", SE + "538-signout-alert-sheet.png", "New",
     "Single confirm; keeps drafts on device. State of: Sign out confirm alert over Settings; drafts stay on device. Door `?settings17=signout-alert`; no launch feature switch."),
    ("delete-account", SE + "539-delete-account-sheet.png", "New",
     "Two-step confirmation: type DELETE, then final alert. Explains what is removed and the 30-day window. State of: Delete account first step (type DELETE); Still row. Door `?settings17=delete-account`; no launch feature switch."),
    ("delete-account-rest", SE + "540-delete-account-rest-sheet.png", "New",
     "After the first ‘Delete’ the person types their password, answers one last question and sees the date their data will go. They can change their mind any time before that. State of: Delete account second step (password, reason, 30 days); Still row. Door `?settings17=delete-account-rest`; no launch feature switch."),
    ("delete-scheduled", SE + "541-delete-scheduled-sheet.png", "Rebuild",
     "The final screen says the exact date and offers ‘Keep my account’. Signing in during the 30 days restores everything. State of: Delete account scheduled state with Keep my account; Still row. Door `?settings17=delete-scheduled`; no launch feature switch."),
    ("settings-sheet-lang", SE + "542-settings-sheet-lang-sheet.png", "New",
     "English with light Pidgin and Hausa interface options, never forced. State of: Language sheet over Settings. Door `?settings17=settings-sheet-lang`; no launch feature switch."),
    ("settings-password", SE + "543-settings-password-sheet.png", "New",
     "Current password, new password with live rules, and sign-out-everywhere option. State of: Change password page with the on-device keyboard state; Save shows the mistakes reference. Door `?settings17=settings-password`; no launch feature switch."),
    ("settings-verify", SE + "544-settings-verify-sheet.png", "New",
     "Lecturers, offices and class reps request a verified badge. Staff ID is checked by an admin; gold is reserved for official offices. State of: Settings → Request verification (badge choice); leads to verify-request. Door `?settings17=settings-verify`; no launch feature switch."),
    ("chat-notifs-one", SE + "545-chat-notifs-one-sheet.png", "New",
     "Per-chat control: All messages, Mentions only, or Mute for 8 hours, 1 week or always. These rows on Chat notifications now open this. State of: Per-chat notifications detail reached from Chat notifications. Door `?settings17=chat-notifs-one`; no launch feature switch."),
]

# Chapter 16 · Notifications & Widgets (The Door Book rows 486–497, 12 screens).
# Every row opens through the chapter's own `?notifs16=<id>` door. Lock-screen and widget
# frames are static reference art. Rows that name features off at launch say so.
NO = '/comparison/design-vs-app/notifs16/app/'
CURATED += [
    ("notifs", NO + "486-notifs-sheet.png", "New",
     "Grouped by time and type, with avatars stacked for multiples. Official notices carry a gold seal. Swipe to dismiss. State of: Shipped Notifications screen (Activity) on the Home tab; filter chips, grouped rows, row targets. Door `?notifs16=notifs`."),
    ("notif-types", NO + "487-notif-types-sheet.png", "New",
     "Rows the first version never drew: connection request, group invitation, vouch request, class moved, event reminder, deadline, Daily Drop, report result, post removed, account approved. State of: Notifications extended row types sheet under Activity. Door `?notifs16=notif-types`."),
    ("notif-rows-more", NO + "488-notif-rows-more-sheet.png", "New",
     "Every row type, each with an action: reply, vouch request, event reminder, deadline, Clash, report result, strike, verification result, trip request. Swipe a row to dismiss it. State of: Notifications more-row variants (reply, vouch, reminders, report, verification, trip). Trip row uses `rides`, off at launch. Door `?notifs16=notif-rows-more`."),
    ("notif-filters", NO + "489-notif-filters-sheet.png", "New",
     "Mentions, Official and Connects each show their own content. ‘Official’ no longer opens the empty page by mistake. State of: Notifications filter view for Official notices. Door `?notifs16=notif-filters`."),
    ("vouch-request", NO + "490-vouch-request-sheet.png", "New",
     "The other end of ‘a classmate vouches for me’. The person asked sees who is asking, their details, and decides. State of: Vouch request detail opened from the vouch row in notifications. Door `?notifs16=vouch-request`."),
    ("notifs-empty", NO + "491-notifs-empty-sheet.png", "Rebuild",
     "Friendly empty state; no guilt. State of: Notifications empty state on Home tab. Door `?notifs16=notifs-empty`."),
    ("lockscreen", NO + "492-lockscreen-sheet.png", "New",
     "Rich push notifications: morning class reminder, official notice and streak warning. Max 3 a day. State of: iOS lock-screen rich push reference frame (static art): class reminder, official notice, streak warning. Door `?notifs16=lockscreen`."),
    ("lockscreen-actions", NO + "493-lockscreen-actions-sheet.png", "New",
     "Press and hold (or pull down) the ‘Class in 40 min’ notification and two buttons appear. Check in only works inside the class window and place; otherwise it opens the app. State of: Lock-screen expanded notification with Check in and Snooze actions (static art). Door `?notifs16=lockscreen-actions`."),
    ("lock-snoozed", NO + "494-lock-snoozed-sheet.png", "New",
     "After Snooze the notification disappears and returns in 10 minutes. It returns once more at most and stops when the class starts. State of: Lock-screen snoozed notification with Undo (static art). Door `?notifs16=lock-snoozed`."),
    ("widget", NO + "495-widget-sheet.png", "New",
     "Next-class widget, Streak widget and Daily Drop countdown widget for the iOS home screen. State of: Home-screen widgets reference frame (static art): Next class, Streak, Daily Drop (`daily_drop` off at launch). Door `?notifs16=widget`."),
    ("widget-more", NO + "496-widget-more-sheet.png", "New",
     "Two more widgets: Chats (unread messages from your favourite people, tap to open that chat) and Clash scoreboard (your department’s rank and live gap). Plus a Check-in widget that lights up only when your class check-in window is open. State of: Home-screen widgets reference frame (static art): Chats, Check-in, Campus Clash (`campus_clash` off at launch). Door `?notifs16=widget-more`."),
    ("widget-gallery", NO + "497-widget-gallery-sheet.png", "New",
     "Where users learn about widgets. Lists all five with sizes and a preview, and explains how to add one. Lives in Settings → Appearance → Widgets. State of: Widget gallery and settings reached from Settings → Appearance → Widgets. Door `?notifs16=widget-gallery`."),
]

# Chapter 15 · Profile & Identity (The Door Book rows 450–485, 36 screens).
# Every row opens through the chapter's own `?profile15=<id>` door. Rows 469–474 sit behind
# the `gsu_plus` switch, which is off at launch.
PR = '/comparison/design-vs-app/profile15/app/'
CURATED += [
    ("profile-me", PR + "450-profile-me-sheet.png", "New",
     "Identity card with verified badge, department, streak and earned badges. Grid, Moments highlights and Saved tabs. State of: My profile (Activity root) with identity card, stats, actions and Posts grid. Door `?profile15=profile-me`."),
    ("profile-clips", PR + "451-profile-clips-sheet.png", "New",
     "A person’s Clips in a 3-column grid with view counts. Tapping opens the Clips viewer on that Clip. State of: Profile Clips tab with a pinned-first 3-column Clips grid. Door `?profile15=profile-clips`."),
    ("profile-moments-tab", PR + "452-profile-moments-tab-sheet.png", "New",
     "The Moments tab shows Highlights and the last 24 hours. A new profile with nothing yet shows a friendly prompt, not a blank grid. State of: Profile Moments tab with highlights and the friendly empty-profile prompt. Door `?profile15=profile-moments-tab`."),
    ("profile-photo-sheet", PR + "453-profile-photo-sheet-sheet.png", "New",
     "Take a photo, choose one, pick a ready-made picture or use initials. Tapping your photo shows it full size with Edit. State of: Change profile photo bottom sheet: camera, library, ready-made, initials, view full size. Door `?profile15=profile-photo-sheet`."),
    ("profile-about", PR + "454-profile-about-sheet.png", "New",
     "Study details, kept off the photo grid: courses this semester, study place and times, interests, links and ‘Open to’ tags. The owner edits all of it in Edit profile. State of: Profile About tab: courses, study place, open-to tags and interests. Door `?profile15=profile-about`."),
    ("edit-profile-more", PR + "455-edit-profile-more-sheet.png", "New",
     "The rest of Edit profile: your courses, favourite study place, up to 3 links, cover colour or photo, and a live preview. Name, level and department are corrected in Account. State of: Edit profile, second page: courses, study place, links, cover and handle error. Door `?profile15=edit-profile-more`."),
    ("person-menu", PR + "456-person-menu-sheet.png", "New",
     "The three dots no longer jump to ‘Block?’. They open a menu: Share profile, Copy link, Mute, Report, Block. State of: Three-dot menu on another profile: Share, Copy link, Mute, Report, Block. Door `?profile15=person-menu`."),
    ("connect-states", PR + "457-connect-states-sheet.png", "New",
     "Connect is one tap and one-way: the button becomes ‘Connected’ (tap to stop), or ‘Requested’ on private accounts (tap to cancel). If they connect back, it shows ‘Connected · both’. State of: Connect button states: not connected, connected, connect back, mutual and requested. Door `?profile15=connect-states`."),
    ("connections-rest", PR + "458-connections-rest-sheet.png", "New",
     "Two tabs: ‘Connected with you’ (people who connect to you) and ‘You connect with’. Search, remove a person, and an empty state. State of: Connections with both lists, search, remove and empty state. Door `?profile15=connections-rest`."),
    ("profile-roles", PR + "459-profile-roles-sheet.png", "New",
     "Only students and lecturers were drawn. Offices get a gold badge and service hours, clubs get Join and an events strip, class reps get ‘Class notices’ and ‘Message the rep’. State of: Role profiles: office, club and class rep cards. Door `?profile15=profile-roles`."),
    ("profile-missing", PR + "460-profile-missing-sheet.png", "New",
     "Three honest states: you blocked them, they blocked you (shown as ‘not found’), or the account was deleted. State of: Profile missing states: blocked, deleted or not found. Door `?profile15=profile-missing`."),
    ("saved-collections", PR + "461-saved-collections-sheet.png", "New",
     "Collections hold saved posts, Clips and files. Create a new one with +, long-press to rename or delete, tap the bookmark again to remove an item. State of: Saved collections grid with open and new collection actions. Door `?profile15=saved-collections`."),
    ("profile-other", PR + "462-profile-other-sheet.png", "Rebuild",
     "Connect, message and see mutuals. Private accounts show a locked grid until approved. State of: Someone else's profile with Connect, Message and mutuals. Door `?profile15=profile-other`."),
    ("profile-private", PR + "463-profile-private-sheet.png", "Rebuild",
     "Under-18 and private accounts: posts hidden until a connection request is approved. State of: Private profile locked card with Request to connect. Door `?profile15=profile-private`."),
    ("profile-edit", PR + "464-profile-edit-sheet.png", "New",
     "Photo, name, bio, links and visibility of department and level. Live preview card. State of: Edit profile: photo, name, handle, bio, department toggle and theme row. Door `?profile15=profile-edit`."),
    ("profile-badges", PR + "465-profile-badges-sheet.png", "New",
     "Earned and locked badges with progress. Equip up to three on your profile. State of: Badges shelf with earned and locked badges. Door `?profile15=profile-badges`."),
    ("profile-themes", PR + "466-profile-themes-sheet.png", "New",
     "Cosmetic themes and frames only. Core features are never gated. Subscription sheet shows what Plus adds. State of: Profile themes grid with free Emerald and locked Plus themes. Door `?profile15=profile-themes`."),
    ("theme-preview", PR + "467-theme-preview-sheet.png", "New",
     "Before applying a Plus theme, the student sees their own profile in it with a Try for 24 hours option. Free themes apply at once. State of: Plus theme preview in Sunset before applying or trying for 24 hours. Door `?profile15=theme-preview`."),
    ("profile-frames", PR + "468-profile-frames-sheet.png", "Rebuild",
     "A frame is a ring around the profile photo. Free: Plain, Department colour. Plus: Gold, Aurora, Flame (streak). Earned: Campus Connector, Class rep, Top 10 Clash. State of: Profile frames picker: free, Plus and earned rings. Door `?profile15=profile-frames`."),
    ("plus-sheet", PR + "469-plus-sheet-sheet.png", "New",
     "Cosmetic subscription: themes, badges, custom stickers and streak shields. Student pricing, cancel anytime. State of: GSU Connect Plus subscription sheet. Feature switch `gsu_plus` is off at launch. Door `?profile15=plus-sheet`."),
    ("plus-pay", PR + "470-plus-pay-sheet.png", "New",
     "Monthly ₦500, cancel any time. Paid by card or bank transfer; the plan renews on the same date each month and a reminder is sent 3 days before. State of: GSU Connect Plus pay sheet with month/year plan and payment method. Switch `gsu_plus` is off at launch. Door `?profile15=plus-pay`."),
    ("plus-paid", PR + "471-plus-paid-sheet.png", "New",
     "Success. Lists what just unlocked and takes the student straight to themes. State of: GSU Connect Plus welcome screen after payment. Switch `gsu_plus` is off at launch. Door `?profile15=plus-paid`."),
    ("plus-failed", PR + "472-plus-failed-sheet.png", "New",
     "The first payment failed, or a renewal did. The student keeps Plus for a 5-day grace period after a failed renewal. State of: GSU Connect Plus payment failed screen with grace period. Switch `gsu_plus` is off at launch. Door `?profile15=plus-failed`."),
    ("plus-manage", PR + "473-plus-manage-sheet.png", "New",
     "Plan, next payment, card and receipts in one place. Cancel is always visible and never more than two taps away. State of: GSU Connect Plus manage screen with card, receipts and cancel. Switch `gsu_plus` is off at launch. Door `?profile15=plus-manage`."),
    ("plus-cancel", PR + "474-plus-cancel-sheet.png", "New",
     "Cancelling keeps Plus until the end of the paid month. We say what will change and offer a pause; there is no guilt-trip. State of: GSU Connect Plus cancel screen with keep, cancel and pause. Switch `gsu_plus` is off at launch. Door `?profile15=plus-cancel`."),
    ("profile-followers", PR + "475-profile-followers-sheet.png", "New",
     "Connections / Connected tabs with search and inline connect-back. State of: Connections list with search and inline connect-back buttons. Door `?profile15=profile-followers`."),
    ("profile-qr", PR + "476-profile-qr-sheet.png", "New",
     "Your member card, drawn like a premium ID: photo, name, handle, department and level, member-since and matric number, with a holographic foil chip. It is a real 3-D card: tap it and it flips over to reveal your QR code. Other students scan the QR to connect with you in person. State of: My Connect Card front: premium member card with tap-to-flip hint. Door `?profile15=profile-qr`."),
    ("profile-qr-back", PR + "477-profile-qr-back-sheet.png", "Rebuild",
     "The flipped side. A real, scannable QR code (with the GSU Connect mark in the centre) on a white tile, your handle, a ‘Verified GSU student’ line and a barcode-style foil strip. Screen brightness rises automatically while the back is showing. State of: My Connect Card back: QR code, handle, verified line and barcode foil strip. Door `?profile15=profile-qr-back`."),
    ("connect-card-reset", PR + "478-connect-card-reset-sheet.png", "New",
     "Your code can be reset if it was shared by mistake. The button asks first, explains that old codes stop working, and issues a new one immediately. State of: Connect Card reset page explaining old codes stop working. Door `?profile15=connect-card-reset`."),
    ("connect-reset-confirm", PR + "479-connect-reset-confirm-sheet.png", "New",
     "One question. The new code works immediately; your handle doesn’t change. State of: Reset QR code confirm alert with Cancel and Reset. Door `?profile15=connect-reset-confirm`."),
    ("card-scanned", PR + "480-card-scanned-sheet.png", "Rebuild",
     "The receiving side of the Connect Card: scan someone’s code and their mini profile appears with a Connect button — no need to search for them. State of: After scanning a card: scanned mini profile sheet with Connect and Message. Door `?profile15=card-scanned`."),
    ("card-styles", PR + "481-card-styles-sheet.png", "Rebuild",
     "Choose how your card looks. Emerald is the default; Midnight, Sunrise and Gold unlock with Plus or Verified. State of: Card styles picker: Emerald default plus locked Midnight, Sunrise and Gold. Door `?profile15=card-styles`."),
    ("card-wallet", PR + "482-card-wallet-sheet.png", "New",
     "Adds the Connect Card as an Apple Wallet / Google Wallet pass so it is one swipe away without opening the app. The pass shows the QR on the back. State of: Add to Wallet sheet with Apple and Google Wallet buttons. Door `?profile15=card-wallet`."),
    ("profile-lecturer", PR + "483-profile-lecturer-sheet.png", "Rebuild",
     "Verified staff identity with courses, office hours and ‘Ask a question’. Gold verified seal. State of: Lecturer profile with teaching rows, office hours and Ask a question. Door `?profile15=profile-lecturer`."),
    ("profile-saved", PR + "484-profile-saved-sheet.png", "Rebuild",
     "Private collections: Past questions, Recipes, Memes. Only you see this. State of: Saved posts collections grid on the Home tab bar. Door `?profile15=profile-saved`."),
    ("profile-requests", PR + "485-profile-requests-sheet.png", "New",
     "For private accounts. Approve or delete, with a mutual-friends hint. State of: Connection requests list with Confirm and Delete. Door `?profile15=profile-requests`."),
]

# Chapter 14 · Marketplace, Ride Share & Events (The Door Book rows 396–449, 54 screens).
# Every row opens through the chapter's own `?market14=<id>` door. Marketplace, rides and
# paid ticket rows sit behind switches that are off at launch.
MK = '/comparison/design-vs-app/market14/app/'
CURATED += [
    ("market-home", MK + "396-market-home-sheet.png", "New",
     "Buy and sell on campus: phones, books, fashion, food. Verified-student sellers and meet-up spots on campus for safety. State of: Marketplace home. Switch `marketplace` off at launch. Door `?market14=market-home`."),
    ("market-search", MK + "397-market-search-sheet.png", "New",
     "Typing shows suggestions from titles and categories, then results as a grid. The keyboard stays up until the user scrolls. State of: Market search with keyboard state. Switch `marketplace` off at launch. Door `?market14=market-search`."),
    ("market-category", MK + "398-market-category-sheet.png", "New",
     "A category page (here Phones) with sort and filters. Categories: Phones, Books, Fashion, Food, Furniture, Services, Other. State of: Phones category with sort and filters. Switch `marketplace` off at launch. Door `?market14=market-category`."),
    ("market-nothing", MK + "399-market-nothing-sheet.png", "New",
     "No results. We suggest fewer filters, show the closest matches and let the student ask for what they want. State of: Market nothing found. Switch `marketplace` off at launch. Door `?market14=market-nothing`."),
    ("market-loading", MK + "400-market-loading-sheet.png", "New",
     "Skeleton cards keep the grid’s shape while results load. After 8 seconds of waiting, a ‘Taking longer than usual’ line appears with Try again. State of: Market loading skeleton. Switch `marketplace` off at launch. Door `?market14=market-loading`."),
    ("market-listing", MK + "401-market-listing-sheet.png", "New",
     "Photo carousel, price, condition, verified seller card and Message seller. Safe-meetup tip built in. State of: Listing detail with seller card and safe-meetup tip. Switch `marketplace` off at launch. Door `?market14=market-listing`."),
    ("seller-page", MK + "402-seller-page-sheet.png", "New",
     "What the seller card on a listing opens: the seller’s verified badge, rating, items for sale and a Message button. Reporting a seller is in the three dots. State of: Seller page. Switch `marketplace` off at launch. Door `?market14=seller-page`."),
    ("market-report-item", MK + "403-market-report-item-sheet.png", "New",
     "A short list of reasons specific to the Market. Reports are reviewed by moderators; the seller is not told who reported. State of: Report an item sheet. Switch `marketplace` off at launch. Door `?market14=market-report-item`."),
    ("market-saved", MK + "404-market-saved-sheet.png", "New",
     "Everything the student saved from the Market, newest first. A sold item stays for 7 days with a ‘Sold’ tag, then disappears. State of: Saved items. Switch `marketplace` off at launch. Door `?market14=market-saved`."),
    ("market-sell", MK + "405-market-sell-sheet.png", "New",
     "Photos first, then title, price, category and meetup spot. Boost option for visibility. State of: Create listing. Switch `marketplace` off at launch. Door `?market14=market-sell`."),
    ("market-waiting", MK + "406-market-waiting-sheet.png", "New",
     "Every first listing and every listing with a price above ₦100,000 is checked within 15 minutes. The seller sees where it is in the queue. State of: Listing waiting for review. Switch `marketplace` off at launch. Door `?market14=market-waiting`."),
    ("market-live", MK + "407-market-live-sheet.png", "New",
     "Approved. The seller can share it, boost it or go to My items. A push says ‘Your iPhone XR is live’. State of: Listing live. Switch `marketplace` off at launch. Door `?market14=market-live`."),
    ("market-refused", MK + "408-market-refused-sheet.png", "New",
     "A refused listing says exactly why and how to fix it. Repeated refusals add a strike (see Strikes). State of: Listing refused with reasons. Switch `marketplace` off at launch. Door `?market14=market-refused`."),
    ("market-mine", MK + "409-market-mine-sheet.png", "New",
     "Everything the student sells in tabs: Live, Waiting, Sold and Drafts. Each row opens Edit; the row shows views and saves. State of: My items list. Switch `marketplace` off at launch. Door `?market14=market-mine`."),
    ("market-edit", MK + "410-market-edit-sheet.png", "New",
     "The same form as Create listing, with item actions underneath. Changing the price or photos of a live item re-opens review for 15 minutes. State of: Edit item with actions. Switch `marketplace` off at launch. Door `?market14=market-edit`."),
    ("market-sold-sheet", MK + "411-market-sold-sheet-sheet.png", "New",
     "Closes the listing and asks who bought it (optional) so both people can rate each other. State of: Mark as sold sheet. Switch `marketplace` off at launch. Door `?market14=market-sold-sheet`."),
    ("market-remove-confirm", MK + "412-market-remove-confirm-sheet.png", "New",
     "Removing is permanent for the listing; saves and messages stay in chats. State of: Remove listing confirm. Switch `marketplace` off at launch. Door `?market14=market-remove-confirm`."),
    ("market-boost", MK + "413-market-boost-sheet.png", "New",
     "Boost pins a listing to the top of its category. Priced in naira, paid by card or transfer; it never hides other sellers’ items. State of: Boost listing with local price options. Switch `marketplace` off at launch. Door `?market14=market-boost`."),
    ("market-cant-18", MK + "414-market-cant-18-sheet.png", "New",
     "Under-18 accounts can browse and save but cannot sell. The screen is kind, says why, and says when it changes. State of: Selling blocked under 18. Switch `marketplace` off at launch. Door `?market14=market-cant-18`."),
    ("market-cant-unverified", MK + "415-market-cant-unverified-sheet.png", "New",
     "Selling needs a Verified profile (student ID approved). Students who are waiting see where their approval stands. State of: Selling blocked until Verified. Switch `marketplace` off at launch. Door `?market14=market-cant-unverified`."),
    ("rides-home", MK + "416-rides-home-sheet.png", "New",
     "For trips that leave GSU — Gombe Town, the motor park, the airport, home for the weekend. Find people going the same way and split the fare. There are no rides inside the campus. State of: Ride share find a trip. Switch `rides` off at launch. Door `?market14=rides-home`."),
    ("rides-where", MK + "417-rides-where-sheet.png", "New",
     "Two fields. ‘From’ is always a GSU gate (pre-filled); ‘To’ is typed and suggests places outside the campus. Nothing is arranged within GSU. State of: Type from and to with keyboard. Switch `rides` off at launch. Door `?market14=rides-where`."),
    ("rides-nobody", MK + "418-rides-nobody-sheet.png", "New",
     "No trip matches. The student can post their own trip so others can join, or get told when someone posts one. State of: Nobody going that way. Switch `rides` off at launch. Door `?market14=rides-nobody`."),
    ("rides-accepted", MK + "419-rides-accepted-sheet.png", "New",
     "The organiser accepted. A trip chat opens with everyone going, the meeting gate and time are pinned, and the fare split is shown. State of: Request accepted. Switch `rides` off at launch. Door `?market14=rides-accepted`."),
    ("rides-arrived", MK + "420-rides-arrived-sheet.png", "New",
     "Shown on the trip’s end time or when the organiser taps ‘We’ve arrived’. It leads straight to paying your share and rating. State of: Arrived. Switch `rides` off at launch. Door `?market14=rides-arrived`."),
    ("rides-pay", MK + "421-rides-pay-sheet.png", "New",
     "GSU Connect does not take the fare. Each person pays the organiser directly by bank transfer or cash, then marks it paid; the organiser confirms. State of: Pay my share drawn locally. Switch `rides` off at launch. Door `?market14=rides-pay`."),
    ("rides-offer", MK + "422-rides-offer-sheet.png", "New",
     "The organiser’s side. Someone already going out of town (own car, or booking a taxi) posts it so others can join and share the cost. The same form works for ‘I need a group to share a taxi’. State of: Offer a trip. Switch `rides` off at launch. Door `?market14=rides-offer`."),
    ("rides-published", MK + "423-rides-published-sheet.png", "New",
     "Confirms the trip is visible to students. Requests will notify the organiser. State of: Trip published. Switch `rides` off at launch. Door `?market14=rides-published`."),
    ("rides-inbox", MK + "424-rides-inbox-sheet.png", "New",
     "The organiser’s inbox: each request shows trust signals (verified, trips taken, rating) and one-tap Accept or Decline. State of: Join requests inbox. Switch `rides` off at launch. Door `?market14=rides-inbox`."),
    ("rides-request", MK + "425-rides-request-sheet.png", "New",
     "Everything needed to decide: route, meeting gate and time, who is going, how the fare is split and the safety rules. Joining sends a request to the organiser. State of: Trip details. Switch `rides` off at launch. Door `?market14=rides-request`."),
    ("rides-requested", MK + "426-rides-requested-sheet.png", "New",
     "The traveller waits for the organiser. Usually answered in minutes; auto-expires 2 hours before departure. State of: Request sent. Switch `rides` off at launch. Door `?market14=rides-requested`."),
    ("rides-tracking", MK + "427-rides-tracking-sheet.png", "New",
     "Once accepted: the trip chat, meeting gate and a ‘share my trip’ button for safety. On the day it turns into live meeting-point help. State of: Trip confirmed tracking. Switch `rides` off at launch. Door `?market14=rides-tracking`."),
    ("rides-chat", MK + "428-rides-chat-sheet.png", "New",
     "A small group chat created per trip. Pinned message holds time, gate and fare. Closes 24 hours after the trip. State of: Trip chat. Switch `rides` off at launch. Door `?market14=rides-chat`."),
    ("rides-split", MK + "429-rides-split-sheet.png", "New",
     "A tiny calculator so nobody argues. It never moves money; each traveller pays the driver and ticks ‘paid’. State of: Split the fare sheet, calculator only. Switch `rides` off at launch. Door `?market14=rides-split`."),
    ("rides-safety", MK + "430-rides-safety-sheet.png", "New",
     "Send your trip details to someone you trust before you leave, and get one-tap help if something feels wrong. State of: Trip safety sheet. Switch `rides` off at launch. Door `?market14=rides-safety`."),
    ("rides-leave", MK + "431-rides-leave-sheet.png", "New",
     "Confirmation with a late-cancel note so organisers are not left stranded. State of: Leave this trip alert. Switch `rides` off at launch. Door `?market14=rides-leave`."),
    ("rides-rate", MK + "432-rides-rate-sheet.png", "New",
     "Short, kind feedback after a trip. Only the organiser and co-travellers see it; it builds the trust numbers on profiles. State of: Rate the trip. Switch `rides` off at launch. Door `?market14=rides-rate`."),
    ("rides-empty", MK + "433-rides-empty-sheet.png", "New",
     "When nobody is going where you want. Offers a trip alert and a quick offer button. State of: No trips yet. Switch `rides` off at launch. Door `?market14=rides-empty`."),
    ("events-home", MK + "434-events-home-sheet.png", "New",
     "Parties, concerts, talks and faculty events. Free or ticketed with fee-transparent checkout. State of: Events home. Free and ticketed cards. Door `?market14=events-home`."),
    ("event-detail", MK + "435-event-detail-sheet.png", "New",
     "Going / interested counts with friends, map and a Get ticket button. State of: Event detail and ticket button. Door `?market14=event-detail`."),
    ("event-going", MK + "436-event-going-sheet.png", "New",
     "Free events don’t need a ticket. ‘I’m going’ adds it to your calendar, shows friends going and opens the event group chat. State of: Event I am going with group chat and calendar rows. Door `?market14=event-going`."),
    ("event-ticket", MK + "437-event-ticket-sheet.png", "New",
     "Wallet-style ticket with QR for entry. Brightness boosts automatically. State of: Ticket with QR code. Door `?market14=event-ticket`."),
    ("ticket-pay", MK + "438-ticket-pay-sheet.png", "New",
     "Checkout with a visible fee line. Paid by card or bank transfer through the school’s payment partner; free events skip this screen. State of: Ticket checkout sheet with local fee line. Switch `paid_tickets` off at launch. Door `?market14=ticket-pay`."),
    ("ticket-pay-failed", MK + "439-ticket-pay-failed-sheet.png", "New",
     "Says what happened, that the ticket is held for 10 minutes, and gives two ways forward. State of: Ticket payment failed. Switch `paid_tickets` off at launch. Door `?market14=ticket-pay-failed`."),
    ("ticket-refund", MK + "440-ticket-refund-sheet.png", "New",
     "Refund request and status. Full refund up to 48 hours before the event; always full if the organiser cancels. State of: Ticket refund status. Switch `paid_tickets` off at launch. Door `?market14=ticket-refund`."),
    ("tickets-mine", MK + "441-tickets-mine-sheet.png", "New",
     "Going tickets first, then past ones. A Hosting tab lists events the student organises. State of: My tickets list. Switch `paid_tickets` off at launch. Door `?market14=tickets-mine`."),
    ("ticket-used", MK + "442-ticket-used-sheet.png", "New",
     "After the door scan the ticket greys out, the QR is replaced by a tick and the scan time. It stays under Past. State of: Used ticket with check-in time. Switch `paid_tickets` off at launch. Door `?market14=ticket-used`."),
    ("event-cancelled", MK + "443-event-cancelled-sheet.png", "New",
     "When an organiser cancels, every ticket holder gets this screen and a push. Refunds are automatic and full. State of: Cancelled event ticket with refund notice. Switch `paid_tickets` off at launch. Door `?market14=event-cancelled`."),
    ("event-owner", MK + "444-event-owner-sheet.png", "New",
     "The organiser’s page for one event: going and checked-in counts, quick actions, and the money taken for ticketed events. State of: Event owner overview. Door `?market14=event-owner`."),
    ("event-guests", MK + "445-event-guests-sheet.png", "New",
     "Everyone going, searchable, with check-in status. The organiser can message all guests or remove one (refund is automatic). State of: Event guest list. Door `?market14=event-guests`."),
    ("event-scan", MK + "446-event-scan-sheet.png", "New",
     "Camera opens straight to a scan frame. A valid ticket shows a green tick and the guest’s name for 2 seconds; used or fake tickets show red with a sound. State of: Scan tickets at the door, dark camera state. Door `?market14=event-scan`."),
    ("event-edit", MK + "447-event-edit-sheet.png", "New",
     "Same form as Create an event. Changing date, place or price notifies every guest; changing price never affects tickets already paid. State of: Edit event with keyboard and notify note. Door `?market14=event-edit`."),
    ("event-cancel-confirm", MK + "448-event-cancel-confirm-sheet.png", "New",
     "A destructive action with the consequence spelled out: guests are told and any ticket money is refunded automatically. State of: Cancel event confirm alert. Door `?market14=event-cancel-confirm`."),
    ("event-create", MK + "449-event-create-sheet.png", "New",
     "For societies, departments and students. Free events use ‘I’m going’; paid tickets come later. State of: Create an event form. Door `?market14=event-create`."),
]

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
