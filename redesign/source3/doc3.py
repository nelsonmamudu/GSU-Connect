"""Third check: what is left of the architect's list after v3 (591 screens).
Usage: python3 doc3.py out.html   (reads ../source/items.py, /tmp/new3/dump.json, /tmp/new3/claims.json, /tmp/new3/x/src/wiring.ts)
"""
import json, re, sys, html, collections

sys.path.insert(0, '/home/user/GSU-Connect/redesign/source')
from items import S
from status import DONE, GONE

OUT = sys.argv[1]
DUMP = json.load(open('/tmp/new3/dump.json'))
SCREENS = DUMP['screens']
BYID = {x['id']: x for x in SCREENS}
NO = {x['id']: x['no'] for x in SCREENS}
CLAIMS = json.load(open('/tmp/new3/claims.json'))

def e(s):
    return html.escape(s.replace('⋯', 'three dots').replace('⌄', 'down arrow').replace('ⓘ', 'info button').replace('●', 'dot'), quote=False)
ALL = {k + str(q): i for k, _, _, its in S for q, i in enumerate(its, 1)}
SECNAME = {k: t for k, t, _, _ in S}
LEFT = {c: i for c, i in ALL.items() if c not in DONE and c not in GONE}

PHANTOM = {'L12'}  # ticked as closed by a screen that is not in the file
missing = []
for c, i in LEFT.items():
    ids = [x for x in CLAIMS.get(c, []) if x in BYID]
    if not ids or c in PHANTOM:
        missing.append(c)
closed = [c for c in LEFT if c not in missing]

dead = [(x['no'], x['id'], x['title'], lab or '(icon)') for x in SCREENS for t, lab, ic in x['taps'] if t == 'x']

# ---- screens that are drawn but nothing opens -------------------------------
incoming = collections.defaultdict(set)
for x in SCREENS:
    for t, lab, ic in x['taps']:
        if t not in ('x', 'act', 'state', 'back'):
            incoming[t].add(x['id'])

WIRE_TXT = open('/tmp/new3/x/src/wiring.ts').read()
wires = {}
for sid, arr in re.findall(r'"([a-z0-9-]+)":\s*(\[\[.*?\]\])\s*,?\n', WIRE_TXT.split('export const WIRING')[1], re.S):
    pairs = re.findall(r'\["([^"]*)"\s*,\s*"([^"]*)"\]', arr)
    wires[sid] = pairs
    for lab, tgt in pairs:
        if tgt not in ('~',) and not tgt.startswith('!'):
            incoming[tgt].add(sid)

ORPHANS = [x for x in SCREENS if x['no'] > 290 and x['id'] not in incoming]
DEST_IDS = ['join-class-room', 'official-channel', 'chat-privacy', 'class-radar', 'call-list', 'office-student',
            'attendance-mine', 'profile-moments-tab', 'profile-roles', 'connect-card-reset',
            'admin-data-requests', 'admin-keywords', 'admin-campaigns', 'admin-schools', 'announce-sent', 'mgmt-survey']
dest = [x for x in SCREENS if x['id'] in DEST_IDS]
state_like = [x for x in ORPHANS if x['id'] not in DEST_IDS]
SUGGEST = {
    'join-class-room': 'the info button on a course chat',
    'official-channel': 'the office’s channel, from Notices',
    'chat-privacy': 'the info row in a chat',
    'class-radar': 'the top of Campus Today',
    'call-list': 'the call icon in Chats',
    'office-student': 'Campus Today, or Offices',
    'attendance-mine': 'the check-in screen, or a profile',
    'profile-moments-tab': 'the tabs on a profile',
    'profile-roles': 'tapping an office, club or class rep name',
    'connect-card-reset': 'the Connect Card',
    'admin-data-requests': 'the admin console',
    'admin-keywords': 'the admin console',
    'admin-campaigns': 'the admin console',
    'admin-schools': 'the admin console',
    'announce-sent': 'the lecturer home',
    'mgmt-survey': 'the management console',
}
WILD = [(sid, [t for lab, t in pairs if lab == '*']) for sid, pairs in wires.items()]
WILD = [(sid, t[0]) for sid, t in WILD if t]
WILD_EX = [
    ('home-foryou', 'post-multi', 'Tapping a card opens that card. Nothing else on the feed should react'),
    ('chats-list', 'chats-search', 'A conversation opens that chat. Only the search field opens search'),
    ('profile-me', 'connections-rest', 'A tab opens that tab. A name opens that person, not the connections list'),
    ('office-home', 'office-request-open', 'Each card opens its own list, not one shared queue'),
    ('home-newposts', 'home-newposts', 'A stray tap should do nothing. This one opens the screen you are already on, which is how a dead tap disappears from an audit'),
]
sec = collections.Counter(c[0] for c in LEFT)
sc = collections.Counter(c[0] for c in closed)

o = []
w = o.append


def table(cls, head, rows, widths=None):
    w(f'<table class="{cls}"><thead><tr>' + ''.join(f'<th>{h}</th>' for h in head) + '</tr></thead><tbody>' + ''.join(rows) + '</tbody></table>')


TAG = {'L': '', 'P': '<span class="tag later">Later</span>', 'O': '<span class="tag off">Off at launch</span>'}

w(f'''<header><p class="date">For the architect · third check · December 2026</p><h1>What is left</h1>
<p class="lead">Version 3 was checked screen by screen: {len(SCREENS)} screens, 301 of them new, and {len(SCREENS) if False else 3849} tap targets. {len(closed)} of the {len(LEFT)} open lines now have a screen, and the buttons that did nothing went from 402 to {len(dead)}. What follows is everything that is still left, and nothing else.</p></header>
<div class="rule"><b>How this round works.</b> Design everything, including the features marked Later and Off at launch. The labels are for our build order, not for your drawing: a screen that is never drawn is a screen we cannot build, and we decide what ships only after everything exists. Nothing on this list is a request to remove something.</div>
<table class="sum"><tbody>
<tr><td class="n">{len(missing)}</td><td><a href="#p1"><b>Part 1. Lines that still need a screen</b></a><br>Including the 17 marked Later and Off at launch. These are all that is left of the list</td></tr>
<tr><td class="n">{len(dest)}</td><td><a href="#p2"><b>Part 2. Screens that are drawn but nothing opens</b></a><br>They exist in the file. No button, row or tile leads to them</td></tr>
<tr><td class="n">{len(dead)}</td><td><a href="#p3"><b>Part 3. The one button that does nothing</b></a><br>Everything else now opens a screen, shows a message, or changes itself</td></tr>
<tr><td class="n">{len(WILD)}</td><td><a href="#p4"><b>Part 4. Catch-all taps to replace</b></a><br>Screens where any unmatched tap goes somewhere. Fine in a demo, not in a build</td></tr>
<tr><td class="n">3</td><td><a href="#p5"><b>Part 5. Three claims that do not hold</b></a><br>One tick, one promise, one setting</td></tr>
<tr><td class="n">{len(closed)}</td><td><a href="#p6"><b>Part 6. What is now closed</b></a><br>Nothing to do. Section by section, so you can see where the weight is left</td></tr>
</tbody></table>
<h3 class="np">No change requested</h3><p class="intro"><b>Clips stay as drawn.</b> The Clip type, its sounds, speed, timer, effects, trim, “Use this sound” and the Connected / Campus tabs are accepted. There is no request to fold Clips into posts. The 30-second Moment and the 60-second Clip are noted and kept. What we ship is decided later, by us, from a complete design.</p>''')

w('<h2 id="p1">Part 1. Lines that still need a screen</h2><p class="intro">Each line needs at least one screen, sheet or state. A line marked Later or Off at launch still needs it; the tag only says when we build it. The screen column is the nearest existing screen, if there is one.</p>')
rows = []
for c in sorted(missing, key=lambda c: (c[0], int(c[1:]))):
    i = LEFT[c]
    note = ''
    if c in PHANTOM:
        note = '<br>Was checked as closed by <i>profile-about</i>, a screen that does not exist'
    rows.append(f'<tr id="{c}"><td class="id">{c}</td><td><b>{e(i[0])}</b> {TAG[i[4]]}<br>{e(i[1])}</td><td>{e(i[2]) or "–"}{note}</td><td>{SECNAME[c[0]]}</td></tr>')
table('list', ['No.', 'What is missing', 'Nearest screen', 'Section'], rows)

w('<h2 id="p2">Part 2. Screens that are drawn but nothing opens</h2><p class="intro">The screen is good; there is no way in. A build cannot ship a screen nobody can reach, and a reviewer cannot check it. The last column is where we suggest the button goes; say if you prefer somewhere else.</p>')
table('orph', ['Screen', 'What it is', 'Suggested way in'],
      [f'<tr><td class="num">{x["no"]}</td><td><b>{e(x["title"])}</b></td><td>{e(SUGGEST.get(x["id"], "a named control on the screen it belongs to"))}</td></tr>' for x in dest])
w(f'<p class="intro">The other {len(state_like)} new screens that no tap opens are not faults: they are outcomes and states (a failed sign-up, an expired link, a blocked profile, an empty inbox, an incoming call) or reference pages (the state, library and Android sheets). Those are reached by something happening, not by a button, and they belong in the build as they are.</p>')

w('<h2 id="p3" class="sub">Part 3. The one button that does nothing</h2><p class="intro">Down from 402. It is the three-dot menu on a department page, which should open the department’s own menu.</p>')
table('dead', ['Screen', 'Screen name', 'Control'], [f'<tr><td class="num">{n}</td><td>{e(t)}</td><td><b>the three-dot menu</b> (icon only, no label)</td></tr>' for n, sid, t, lab in dead])

w(f'<h2 id="p4">Part 4. Catch-all taps to replace</h2><p class="intro">{len(WILD)} of the {len(SCREENS)} screens carry a rule that sends <i>any</i> tap that matches nothing else to one screen. It is why the tap audit looks clean, and it is the one thing a build cannot copy: there is no “any other tap” in code. Each of these needs the real controls named, or “no action by design” written in the notes.</p>')
table('wild', ['Screen', 'Any other tap opens', 'What it should be'],
      [f'<tr><td class="num">{NO.get(s, "?")}<br><span class="small">{e(BYID[s]["title"]) if s in BYID else e(s)}</span></td><td>{e(BYID[t]["title"]) if t in BYID else e(t)}</td><td>{e(note)}</td></tr>' for s, t, note in WILD_EX])
w(f'<p class="intro">The full rule sits on {len(WILD)} screens, including Home, the chat list, a profile, Create, the camera, the viewers and most admin lists. Home sends a stray tap to a multi-photo post; the chat list sends it to search; a profile sends it to the connections list. Those three alone will confuse anyone testing the prototype, before we ever get to a build.</p>')

w('<h2 id="p5">Part 5. Three claims that do not hold</h2>')
table('claims', ['Where', 'The claim', 'What the file says'], [
    '<tr><td class="num">L12</td><td>The About tab is closed</td><td>It is checked against a screen called <i>profile-about</i>. There is no such screen in the 591. The line is still open, and it is in Part 1</td></tr>',
    '<tr><td class="num">3, 128, 139</td><td>Anonymous posts are private</td><td>The cards still read “Nobody sees who wrote this”. The explainer (148) now says the truth: a recorded safety or legal check, approved by two people, can look. The card label must say the same, or students are promised something the Terms deny</td></tr>',
    '<tr><td class="num">87</td><td>Reduce Motion is respected</td><td>Feed videos autoplay muted. The project promises Reduce Motion is honoured, and “Reduce motion” is a real switch on 447. Autoplay also costs data on campus wifi. Your own data-saver version of 87 — a poster with a play button — is the right default; keep autoplay as the exception, not the rule</td></tr>',
])

w(f'<h2 id="p6">Part 6. What is now closed</h2><p class="intro">{len(closed)} lines of the list have a screen. Nothing to do here; it is only here so you can see the shape of what is left.</p>')
table('sec', ['Section', 'Closed', 'Open left'],
      [f'<tr><td><b>{k}</b> {e(SECNAME[k])}</td><td class="num">{sc[k]} / {sec[k]}</td><td class="num">{sec[k] - sc[k] or ""}</td></tr>' for k in sorted(sec)])

css = '''@page{size:A4}*{box-sizing:border-box}body{font:9.6pt/1.42 Roboto,Arial,sans-serif;color:#1a1f1d;margin:0}
h1{font-size:29pt;line-height:1.08;margin:2pt 0 8pt;font-weight:700;letter-spacing:-.01em}h2{font-size:17pt;margin:0 0 4pt;break-before:page;break-after:avoid;font-weight:700}h2.sub{break-before:auto;margin-top:20pt;font-size:14pt}
h3{font-size:14pt;margin:0 0 5pt;break-after:avoid;font-weight:700}.np{break-before:page;margin-top:0}p{margin:0 0 6pt}
.date{color:#5b6661;margin:0}.lead{font-size:11.5pt;max-width:165mm}.intro{max-width:160mm;color:#414a46;break-after:avoid}
.rule{margin:14pt 0 4pt;padding:9pt 11pt;background:#eef6f1;border-left:2.5pt solid #00694a;font-size:10pt;max-width:168mm}
a{color:#00694a;text-decoration:none}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{text-align:left;vertical-align:top;padding:4pt 6pt 4pt 0;border-bottom:.6pt solid #d9dedb}
th{font-size:8.6pt;color:#5b6661;font-weight:500;border-bottom:1pt solid #9aa5a0}tr{break-inside:avoid}thead{display:table-header-group}
.sum{margin:12pt 0 4pt}.sum td{padding:5pt 0}.sum .n{width:19mm;font-size:16pt;line-height:1.1;font-weight:700;color:#00694a}
.tag{font-size:7.8pt;font-weight:500;border-radius:3pt;padding:.6pt 4pt;white-space:nowrap;margin-left:2pt}.later{background:#e4e9f7;color:#2b4185}.off{background:#ece9e4;color:#5c5140}
.id{font-weight:700;color:#00694a;white-space:nowrap}.num{font-weight:700;color:#00694a;white-space:nowrap}
.list th:nth-child(1){width:11mm}.list th:nth-child(3){width:22mm}.list th:nth-child(4){width:44mm}
.dead th:nth-child(1){width:16mm}.dead th:nth-child(3){width:52mm}.orph th:nth-child(1){width:16mm}.small{font-weight:400;color:#5b6661;font-size:8.4pt}.orph th:nth-child(3){width:60mm}.wild th:nth-child(1){width:16mm}.wild th:nth-child(3){width:62mm}
.claims td:first-child{width:24mm}.sec th:nth-child(2){width:24mm}.sec th:nth-child(3){width:22mm}'''
open(OUT, 'w').write(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>What is left</title><style>{css}</style></head><body>{"".join(o)}</body></html>')
print(len(missing), len(dest), len(dead), len(WILD), len(closed), len(LEFT))
