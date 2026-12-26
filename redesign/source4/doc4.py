"""Final notes for the architect after v4 (667 screens). Usage: python3 doc4.py out.html"""
import json, re, sys, html, collections

OUT = sys.argv[1]
D = json.load(open('/tmp/fin/dump.json'))
S = D['screens']
BY = {x['id']: x for x in S}
NO = {x['id']: x['no'] for x in S}
V3 = {x['id']: x['no'] for x in json.load(open('/tmp/new3/dump.json'))['screens']}
e = lambda s: html.escape(str(s).replace('⋯', 'three dots'), quote=False)

taps = sum(len(x['taps']) for x in S)
dead = sum(t == 'x' for x in S for t, _, _ in x['taps'])
W = open('/tmp/fin/x/src/wiring.ts').read().split('export const WIRING')[1]
wires = {sid: re.findall(r'\["([^"]*)"\s*,\s*"([^"]*)"\]', arr)
         for sid, arr in re.findall(r'"([a-z0-9-]+)":\s*(\[\[.*?\]\])\s*,?\n', W, re.S)}
catch = sum(1 for p in wires.values() for m, _ in p if m == '*')
moved = sum(1 for k, n in V3.items() if k in NO and NO[k] != n)

inc = collections.defaultdict(set)
for x in S:
    for t, lab, ic in x['taps']:
        if t not in ('x', 'act', 'state', 'back'):
            inc[t].add(x['id'])
for a, ps in wires.items():
    for lab, tgt in ps:
        if tgt not in ('~',) and not tgt.startswith('!'):
            inc[tgt].add(a)
orph = [x for x in S if x['id'] not in inc]

CLIP = [
    ('208', 'Clip · menu', 'a three-dot button on the Clip', 'E9 · the player has heart, comment, save and share, and no three-dot'),
    ('209', 'Sound page', 'the sound name under the caption on the Clip', 'E10 · "Original sound · @chidi.o" looks tappable and is not'),
    ('213', 'Clip comments · write a comment', 'the comment field in the comments sheet (219)', 'E11 · the sheet has no field and no Send'),
]
BROKEN = [
    ('207', 'Clips viewer', 'the bookmark (1.2k)', 'the comments sheet, 219', 'It should save the Clip, or open Saved'),
    ('113', 'Post detail', 'there is no three-dot at all', '–', 'The post menu exists (post-menu) but only in the feed. Add it here too'),
]
ORPH = [
    ('274', 'Chats · Archived', 'the Chats list, above the conversations'),
    ('358', 'Past question · answers and votes', 'a past question on 356'),
    ('348', 'Class page · files and three-dot menu', 'a class card on Campus Today'),
    ('316', 'Class chat · info, Seen by, pinned', 'the info button on a class chat'),
    ('461', 'Saved · open one, new collection', 'the Saved tab on a profile'),
    ('612', 'Admin · audit record details', 'a row in the admin audit list'),
    ('247', 'Points · how I earned them', 'Points on a profile or the fun hub'),
    ('246', 'Streak · 7 and 100 days, and chat streaks', 'the streak counter'),
    ('240', 'Photo contest · enter, vote, winner', 'the fun hub'),
    ('243', "Friends’ Drop results · ranked", 'the Daily Drop result'),
    ('263', 'Wrapped · not ready yet', 'Wrapped before December'),
    ('226', 'Class reps and lecturers lists', 'Explore · People, or the search tabs'),
]

o = []
w = o.append


def table(cls, head, rows):
    w(f'<table class="{cls}"><thead><tr>' + ''.join(f'<th>{h}</th>' for h in head) + '</tr></thead><tbody>' + ''.join(rows) + '</tbody></table>')


w(f'''<header><p class="date">For the architect · final check · December 2026</p><h1>Everything on the list is drawn</h1>
<p class="lead">Version 4 checked: {len(S)} screens, 76 of them new, {taps:,} tap targets, and <b>{dead} that do nothing</b>. All 25 open lines have a real screen, all 16 screens that nothing opened now have a named control, the 188 catch-all rules are gone, and the three claims now hold. What follows is the short list of things that would still bite us in a build, and nothing else.</p></header>
<table class="sum"><tbody>
<tr><td class="n">3</td><td><a href="#p1"><b>Screens drawn for the list that no button opens</b></a><br>The Clip menu, the sound page and the Clip comment field. Their buttons were never added</td></tr>
<tr><td class="n">2</td><td><a href="#p2"><b>Wrong targets</b></a><br>The Clip save opens the comments, and Post detail has no three-dot at all</td></tr>
<tr><td class="n">{len(ORPH)}</td><td><a href="#p3"><b>Destinations with no way in</b></a><br>Real screens nobody can reach now that the catch-all rules are gone</td></tr>
<tr><td class="n">{moved}</td><td><a href="#p4"><b>Screen numbers moved</b></a><br>Of the 591 screens in the last round, {moved} have a different number today</td></tr>
</tbody></table>

<h2 id="p1">Part 1. Drawn for the list, but no button opens it</h2>
<p class="intro">These three exist because of lines E9, E10 and E11. The screens are right; the control that should open them is missing, so they can only be reached from the atlas list. This is the same fault as the class radar last round, in the one place where it matters most: the Clips flow.</p>''')
table('t', ['Screen', 'What it is', 'The button that should open it', 'The line'],
      [f'<tr><td class="num">{n}</td><td><b>{e(t)}</b></td><td>{e(b)}</td><td>{e(note)}</td></tr>' for n, t, b, note in CLIP])

w('<h2 id="p2">Part 2. Wrong targets</h2><p class="intro">Both are on screens we will build first.</p>')
table('t', ['Screen', 'Where', 'Opens now', 'Should open'],
      [f'<tr><td class="num">{n}<br><span class="small">{e(title)}</span></td><td>{e(where)}</td><td>{e(now)}</td><td>{e(should)}</td></tr>' for n, title, where, now, should in BROKEN])

w('<h2 id="p3">Part 3. Destinations with no way in</h2><p class="intro">Removing the catch-all rules was the right fix, and it left these twelve with no route: before, a stray tap happened to open them. Every one is a screen a student or a staff member would press something to see. The other screens that no tap opens are states and card samples (a failed sign-up, an empty inbox, a poster-first video card) and belong as they are.</p>')
table('t', ['Screen', 'What it is', 'Where the button should go'],
      [f'<tr><td class="num">{n}</td><td><b>{e(t)}</b></td><td>{e(where)}</td></tr>' for n, t, where in ORPH])

w(f'''<h2 id="p4">Part 4. Screen numbers moved</h2>
<p class="intro">The last round kept every screen on its old number, which is why the list and the atlas could talk to each other. This round inserted new screens into the flows, so {moved} of the 591 have a different number today. Example: the anonymous feed was 128 and is now 134; edit post was 130 and is now 128. Any number written in an older document now points at a different screen.</p>
<p class="intro"><b>What we need:</b> numbers frozen from here. New screens take the next free number at the end, whatever flow they belong to, or the number stops being a reference. Screen names (ids) are stable and always will be; if numbers must move, we will switch to names.</p>
<h2 id="p5">What is confirmed</h2>
<p class="intro">Measured on the file, not taken from the change notes.</p>''')
table('ok', ['Check', 'Result'], [
    f'<tr><td>Tap targets that do nothing</td><td><b>{dead}</b> of {taps:,}. Last round: 402 of 3,849</td></tr>',
    '<tr><td>Catch-all “any other tap” rules</td><td><b>0</b>. Last round: 188 screens</td></tr>',
    '<tr><td>The 25 open lines</td><td><b>25 of 25</b> have a screen that exists. Every cited screen was found in the file</td></tr>',
    '<tr><td>The 16 screens nothing opened</td><td><b>16 of 16</b> now have a named control on a real screen</td></tr>',
    '<tr><td>L12 was checked against a screen that did not exist</td><td>Fixed: <i>profile-about</i> is now screen 454, reached from the About tab</td></tr>',
    '<tr><td>“Nobody sees who wrote this”</td><td><b>0 screens</b> still say it. 19 now say “Hidden from students”, and Welcome 2 explains the two-person check</td></tr>',
    '<tr><td>Feed video</td><td>87 is now “video post (poster first)”. Autoplay is opt-in and off with Reduce Motion</td></tr>',
    '<tr><td>Later and Off at launch</td><td>Drawn in full, as asked: Market 9 screens, rides, tickets, Plus, live rooms, tips, memes, sticker packs, anonymous chat</td></tr>',
])

css = '''@page{size:A4}*{box-sizing:border-box}body{font:9.6pt/1.42 Roboto,Arial,sans-serif;color:#1a1f1d;margin:0}
h1{font-size:28pt;line-height:1.08;margin:2pt 0 8pt;font-weight:700;letter-spacing:-.01em}h2{font-size:17pt;margin:0 0 4pt;break-before:page;break-after:avoid;font-weight:700}
#p1{break-before:auto;margin-top:20pt;font-size:15pt}#p4{break-before:page;margin-top:0;font-size:15pt}#p5{break-before:auto;margin-top:20pt;font-size:15pt}
p{margin:0 0 6pt}.date{color:#5b6661;margin:0}.lead{font-size:11.5pt;max-width:165mm}.intro{max-width:162mm;color:#414a46;break-after:avoid}
a{color:#00694a;text-decoration:none}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{text-align:left;vertical-align:top;padding:4pt 6pt 4pt 0;border-bottom:.6pt solid #d9dedb}
th{font-size:8.6pt;color:#5b6661;font-weight:500;border-bottom:1pt solid #9aa5a0}tr{break-inside:avoid}thead{display:table-header-group}
.sum{margin:12pt 0 4pt}.sum td{padding:5pt 0}.sum .n{width:19mm;font-size:16pt;line-height:1.1;font-weight:700;color:#00694a}
.num{font-weight:700;color:#00694a;white-space:nowrap}.small{font-weight:400;color:#5b6661;font-size:8.4pt}
t{} .t th:nth-child(1){width:14mm}.t tr td:first-child{width:14mm}.ok th:nth-child(1){width:64mm}.ok td,.ok th{padding-top:2.7pt;padding-bottom:2.7pt}'''
open(OUT, 'w').write(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Final notes</title><style>{css}</style></head><body>{"".join(o)}</body></html>')
print(len(S), taps, dead, catch, moved, len(ORPH))
