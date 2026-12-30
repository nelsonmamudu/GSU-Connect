"""Writes the page for the PDF. Usage: python3 doc.py out.html (needs the redesign's screen list, dump.json)"""
import json,re,sys,html
from items import S
from parts import *
from status import *
cap=lambda s: re.sub(r'^(three|down|info)',lambda m:m[1].capitalize(),s)
D=json.load(open(sys.argv[2] if len(sys.argv)>2 else '/tmp/new2/dump.json'))['screens']
e=lambda s: cap(html.escape(s.replace('⋯ menu','three-dot menu').replace('no ⋯ button','no three-dot button').replace('⋯','three dots').replace('⌄','down arrow').replace('ⓘ','info button'),quote=False))
for d_ in [c for _,rows in DEAD for *_,c in rows]+[c for *_,c in WRONG]+[c for *_,c in SETTLED]:
    for m in re.findall(r'\b[A-Q]\d{1,2}\b',d_): assert m in {k+str(q) for k,_,_,its in S for q,_ in enumerate(its,1)} and m not in DONE and m not in GONE,(m,d_)
def refs(s):  # list numbers become links
    return re.sub(r'\b([A-Q]\d{1,2})\b',lambda m:f'<a href="#{m[1]}">{m[1]}</a>' if m[1] in IDS else m[1],e(s))
NAME={k+str(q):i[0] for k,_,_,its in S for q,i in enumerate(its,1)}
def named(s):  # code plus its name, one per line
    out=[]
    for x in re.split(r'[,;] (?=[A-Q]\d)|; ',s):
        out.append(refs(x)+(' '+e(NAME[x]) if x in NAME else ''))
    return '<br>'.join(out)
ALL={k+str(q):i for k,_,_,its in S for q,i in enumerate(its,1)}
LEFT={c:i for c,i in ALL.items() if c not in DONE and c not in GONE}
IDS=set(ALL)
tot=len(LEFT); cnt=lambda w:sum(i[4]==w for i in LEFT.values())
dead=sum(t=='x' for s in D for t,_,_ in s['taps'])
def src(s): return ', '.join(([ 'Plan'] if 'P' in s else [])+(['App'] if 'A' in s else [])) or 'Redesign'
TAG={'L':'','P':'<span class="tag later">Later</span>','O':'<span class="tag off">Off</span>'}
PT='<span class="tag partly">Partly drawn</span>'
o=[]; w=o.append
def part(n,id,t,intro): w(f'<h2 id="{id}">Part {n}. {e(t)}</h2><p class="intro">{intro}</p>')
def table(cls,head,rows): w(f'<table class="{cls}"><thead><tr>'+''.join(f'<th>{h}</th>' for h in head)+'</tr></thead><tbody>'+''.join(rows)+'</tbody></table>')
w(f'''<header><p class="date">For the architect · second check · December 2026</p><h1>What the redesign is still missing</h1>
<p class="lead">The new version (290 screens) was checked line by line against the first list, the plan, and all 508 screens of the app as it is today. {len(DONE)} of the first 341 lines are done, and {len(GONE)} are no longer needed. This list has everything that is left, plus 6 new lines. One thing is now decided: how video works, in Part 5.</p></header>
<table class="sum"><tbody>
<tr><td class="n">{tot}</td><td><a href="#p1"><b>Part 1. Missing screens and states</b></a><br>{len(PART)} are partly drawn and {tot-len(PART)} are not drawn. {cnt("L")} are needed for launch, {cnt("P")} later, {cnt("O")} belong to features switched off at launch</td></tr>
<tr><td class="n">{sum(1 for r in STATE for c in r[1:] if not c)}</td><td><a href="#p2"><b>Part 2. Missing loading, empty, error and offline looks</b></a><br>One table for the {len(STATE)} main places in the app</td></tr>
<tr><td class="n">{dead}</td><td><a href="#p3"><b>Part 3. Buttons that do nothing</b></a><br>On {sum(any(t=="x" for t,_,_ in s["taps"]) for s in D)} screens. {len(WRONG)} more open the wrong page</td></tr>
<tr><td class="n">{len(NOLINK)}</td><td><a href="#p4"><b>Part 4. Places with no good way in</b></a><br>The screen is drawn, but the button that should open it does not</td></tr>
<tr><td class="n">{len(DEC)}</td><td><a href="#p5"><b>Part 5. Decisions we still need from you</b></a><br>And your {len(SETTLED)} answers, with the screens that do not match them yet</td></tr>
<tr><td class="n">{len(OPT)}</td><td><a href="#p6"><b>Part 6. Extra ideas</b></a><br>Common in the six big apps, but in neither the plan nor the redesign. Not answered yet</td></tr>
<tr><td class="n">{len(FIX)}</td><td><a href="#p7"><b>Part 7. Small drawing mistakes</b></a><br>Nothing to do. They are fixed while building</td></tr>
<tr><td class="n">{len(DONE)}</td><td><a href="#p8"><b>Part 8. What is done now</b></a><br>Nothing to do</td></tr>
</tbody></table>
<h3>Do these first</h3><ol class="top">
<li><b>Getting in.</b> There is no page to set a new password ({refs("A21")}), nothing for a refused sign-up ({refs("A18")}), and lecturers, staff and applicants get the student's form ({refs("A10")} to {refs("A12")}).</li>
<li><b>The promise about anonymous posts.</b> Screens 3 and 68 say nobody can ever see who wrote one. Your Terms (225) and screen 254 say two people can. Students must read the truth.</li>
<li><b>Everyday chat.</b> The message menu and the + menu are drawn, but none of their results are ({refs("H10")} to {refs("H20")}).</li>
<li><b>Everyday posts.</b> Reshare, delete, saved, videos, and the menus on comments ({refs("B2")} to {refs("B16")}).</li>
<li><b>Campus tools.</b> A student cannot add a class or a grade, or open the calendar ({refs("I1")}, {refs("I4")}, {refs("I18")}).</li>
<li><b>Staff can look but not act.</b> Most of the new admin lists open nothing when a row is tapped ({refs("P22")} to {refs("P44")}).</li>
<li><b>Things the app already has.</b> The class radar ({refs("H40")}) is live today and is not drawn. The switch that makes glass solid ({refs("N10")}) is protected by the project's own rules, and is not drawn either.</li>
<li><b>One-way or two-way connections.</b> Decision 1 changes the profile, the lists and the requests.</li></ol>
<h3 class="np">How to read the lists</h3><dl class="key">
<dt>No.</dt><dd>The numbers are the same as in the first list. Where a number is missing, that line is done (Part 8).</dd>
<dt>Screen</dt><dd>The number in the new version. The names are on the last pages. A dash means there is no such screen yet.</dd>
<dt>From</dt><dd>Who asks for it: the plan, the app today, or the redesign itself, which shows or promises it without drawing it.</dd>
<dt>{TAG["P"]}</dt><dd>The plan puts it after launch.</dd><dt>{TAG["O"]}</dt><dd>Hidden at launch: market, ride share, calls, anonymous comments. Everything with no label is needed for launch.</dd>
<dt>No drawing</dt><dd>If something should look like another screen, write that screen's number next to it. Then it needs no drawing. A sentence in the notes is not enough when it does not say what the page looks like.</dd></dl>''')
part(1,'p1','Missing screens and states','Each line needs at least one new screen, sheet, message or state.')
def row(c,i):
    scr,txt=i[2],refs(EDIT.get(c,i[1]))
    if c in PART: scr,a,b=PART[c]; txt=f'Drawn: {refs(a)}.<br>Still missing: {refs(b)}.'.replace('..','.')
    return f'<tr id="{c}"><td class="id">{c}</td><td><b>{e(i[0])}</b> {PT if c in PART else ""} {TAG[i[4]]}'+(f'<br>{txt}' if txt else '')+f'</td><td>{scr or "–"}</td><td>{src(i[3])}</td></tr>'
SEC=[(k,t,note,[(k+str(q),i) for q,i in enumerate(its,1) if k+str(q) in LEFT]) for k,t,note,its in S]
w('<p class="toc">'+' '.join(f'<a href="#s{k}"><b>{k}</b> {e(t)} ({len(x)})</a>' for k,t,_,x in SEC)+'</p>')
for k,t,note,its in SEC:
    w(f'<h3 id="s{k}">{k}. {e(t)}</h3>'+(f'<p>{e(note)}</p>' if note else ''))
    table('list',['No.','What is missing','Screen','From'],[row(c,i) for c,i in its])
part(2,'p2','Loading, empty, error and offline looks','A number means it is drawn on that screen. The redesign also has one general screen each for offline (231), error (232) and slow network (233). Many places can share one look, so tell us where a shared one is enough.')
cell=lambda c: f'<td>Screen {c}</td>' if c else '<td class="no">Missing</td>'
table('state',['Place','Loading','Empty','Could not load','Offline'],[f'<tr><td><b>{e(r[0])}</b></td>'+''.join(map(cell,r[1:]))+'</tr>' for r in STATE])
part(3,'p3','Buttons that do nothing',f'{dead} places are drawn as buttons but lead nowhere. Seven of them are on 93 and 94, which the video decision removes. Some need a page. Others need only a changed look, like a switch that turns on. Some other controls are only pictures of a button, so they are listed here too. The last column gives the missing screen from Part 1, or what still has to be decided.')
for g,rows in DEAD:
    w(f'<h3>{e(g)}</h3>'); table('dead',['Screen','Buttons','What is needed'],[f'<tr><td>{e(a)}</td><td><b>{e(b)}</b></td><td>{named(c)}</td></tr>' for a,b,c in rows])
w('<h3 class="np">Buttons that open the wrong page</h3>'); table('wrong',['Screen','Button','Opens now','Should open'],[f'<tr><td>{a}</td><td><b>{e(b)}</b></td><td>{e(c)}</td><td>{named(x)}</td></tr>' for a,b,c,x in WRONG])
part(4,'p4','Places with no good way in','These screens are drawn. Tell us where the button goes, or accept the suggestion.')
table('dead',['Screen','Name','Suggested place for the button'],[f'<tr><td>{a}</td><td><b>{e(b)}</b></td><td>{e(c)}</td></tr>' for a,b,c in NOLINK])
part(5,'p5','Decisions we still need from you','Where nothing is decided, the redesign wins, except for anything that must match the Terms.')
table('dec',['No.','Question','Redesign','Plan','App today'],[f'<tr id="d{q}"><td class="id">{q}</td><td><b>{e(a)}</b><br>{e(n)}</td><td>{e(r)}</td><td>{e(p)}</td><td>{e(ap or "–")}</td></tr>' for q,(a,r,p,ap,n) in enumerate(DEC,1)])
w('<h3 class="np">Your answers so far</h3><p class="intro">Thank you. We follow these. The last column shows where the screens still say something else.</p>'); table('set',['Subject','Your answer','Still to change'],[f'<tr><td><b>{e(a)}</b></td><td>{e(b)}</td><td>{refs(c) or "Nothing"}</td></tr>' for a,b,c in SETTLED])
w('<h3 class="np">Decided since the last list: how video works</h3><p class="intro">Chosen on 24 December 2026, before the video screens are built. It replaces the Clip flow that was drawn: two screens go, and nothing new is needed in their place.</p>')
table('vid',['','Moment','Post with a video','The Videos tab'],[
'<tr><td><b>What it is</b></td><td>A photo or a video, once</td><td>The same recording, kept</td><td>Not a new kind of post. It is the same public videos, watched full screen</td></tr>',
'<tr><td><b>Longest</b></td><td>30 seconds</td><td>60 seconds</td><td>The same videos</td></tr>',
'<tr><td><b>Where it lives</b></td><td>The ring at the top of Home, for 24 hours</td><td>The feed, and the profile</td><td>Explore to Videos, and a Videos tab on a profile</td></tr>',
'<tr><td><b>Who sees it</b></td><td>The people you pick</td><td>The audience you pick</td><td>Only videos whose audience is Everyone</td></tr>',
'<tr><td><b>In the feed</b></td><td>–</td><td>A still picture with a play button. Sound starts when it is tapped</td><td>Plays by itself. Swipe up for the next one</td></tr>'])
w('<ol class="top">'
'<li><b>One camera.</b> Post, Moment or Anonymous is chosen <i>before</i> recording, so the 30 or 60 second stop is true while recording. The choice can still be changed on the preview screen.</li>'
'<li><b>Screens 93 (Record a Clip) and 94 (Post a Clip) are not needed.</b> Nothing replaces them: the camera and the post details page already do the work.</li>'
'<li><b>Sound reuse, remixing and the sound page go with them.</b> None of it is in the plan for launch.</li>'
'<li><b>The Clips tab on a profile (184) becomes Videos</b>, and holds only public videos. The tab still needs its empty and loading looks (E12), and the full-screen player still needs a three-dot menu (E9).</li>'
'<li><b>No autoplay in the feed.</b> The project\'s own rules promise Reduce Motion is respected, and a list that plays by itself breaks that promise. It is also the kindest thing to do to a student\'s data.</li>'
'<li><b>A lecture, a whole class, anything past 60 seconds</b> is a file in the Study Library, not a post.</li></ol>')
part(6,'p6','Extra ideas','WhatsApp, Telegram, Instagram, Threads, X or Facebook have these. Nobody has asked for them and the new version does not mention them. Say yes or no, or skip this page.')
w('<ul class="cols">'+''.join(f'<li>{e(x)}</li>' for x in OPT)+'</ul>')
part(7,'p7','Small drawing mistakes','No answer needed. They are fixed while the screens are built.')
table('fix',['Screen','Mistake'],[f'<tr><td>{a}</td><td>{e(b)}</td></tr>' for a,b in FIX])
part(8,'p8','What is done now','Checked in the new version. A few buttons on these screens still do nothing. They are in Part 3.')
table('done',['No.','What','Screen'],[f'<tr id="{c}"><td class="id">{c}</td><td><b>{e(ALL[c][0])}</b></td><td>{DONE[c]}</td></tr>' for c in ALL if c in DONE]+[f'<tr id="{c}"><td class="id">{c}</td><td><b>{e(ALL[c][0])}</b><br>{e(GONE[c])}</td><td>Not needed</td></tr>' for c in ALL if c in GONE])
w('<h2 id="names">Screen numbers in the new version</h2><p class="intro">The same numbers the redesign shows under each screen.</p><ol class="names">'+''.join(f'<li>{e(s["title"])}</li>' for s in D)+'</ol>')
css='''@page{size:A4}*{box-sizing:border-box}body{font:9.6pt/1.42 Roboto,Arial,sans-serif;color:#1a1f1d;margin:0}
h1{font-size:27pt;line-height:1.1;margin:2pt 0 8pt;font-weight:700;letter-spacing:-.01em}h2{font-size:17pt;margin:0 0 4pt;break-before:page;break-after:avoid;font-weight:700}
h3{font-size:12pt;margin:15pt 0 5pt;break-after:avoid;font-weight:700}p{margin:0 0 6pt}.date{color:#5b6661;margin:0}.lead{font-size:11.5pt;max-width:165mm}.intro{max-width:160mm;color:#414a46;break-after:avoid}
a{color:#00694a;text-decoration:none}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{text-align:left;vertical-align:top;padding:4pt 6pt 4pt 0;border-bottom:.6pt solid #d9dedb}
th{font-size:8.6pt;color:#5b6661;font-weight:500;border-bottom:1pt solid #9aa5a0}tr{break-inside:avoid}thead{display:table-header-group}
.sum{margin:12pt 0 4pt}.sum td{padding:5pt 0}.sum .n{width:19mm;font-size:16pt;line-height:1.1;font-weight:700;color:#00694a}
.top{margin:0;padding-left:15pt}.top li{margin:0 0 4pt;padding-left:3pt}.key{display:grid;grid-template-columns:22mm 1fr;gap:3pt 0;margin:0}dt{font-weight:700}dd{margin:0}
.tag{font-size:7.8pt;font-weight:500;border-radius:3pt;padding:.6pt 4pt;white-space:nowrap}.later{background:#e4e9f7;color:#2b4185}.off{background:#ece9e4;color:#5c5140}.partly{background:#dff0e8;color:#00573d}.wrong th:nth-child(1){width:20mm}.wrong th:nth-child(2){width:44mm}.wrong th:nth-child(4){width:58mm}.set th:nth-child(1){width:34mm}.set th:nth-child(3){width:68mm}.done th:nth-child(1){width:11mm}.done th:nth-child(3){width:34mm}
.id{font-weight:700;color:#00694a;white-space:nowrap}.list th:nth-child(1){width:11mm}.list th:nth-child(3){width:30mm}.list th:nth-child(4){width:19mm}
.dead th:nth-child(1){width:24mm}.dead th:nth-child(3){width:78mm}#p1,#p7{break-before:auto;margin-top:22pt}.np{break-before:page;margin-top:0;font-size:14pt}.state td,.state th{padding-top:3.2pt;padding-bottom:3.2pt}.state th:first-child{width:56mm}.no{color:#a12b1f}
.dec{font-size:9pt}.dec th:nth-child(1){width:8mm}.dec th:nth-child(2){width:52mm}.vid th:nth-child(1){width:24mm}.fix th:first-child{width:24mm}
.toc{columns:2;column-gap:8mm;margin:4pt 0 0}.toc a{display:block;padding:1.5pt 0;break-inside:avoid}.cols{columns:2;column-gap:8mm;padding-left:12pt;margin:4pt 0}.cols li{margin:0 0 3pt;break-inside:avoid}
.names{columns:3;column-gap:7mm;padding-left:18pt;margin:0;font-size:8.6pt;line-height:1.35}.names li{margin:0 0 2pt;break-inside:avoid}.names li::marker{font-weight:700;color:#00694a}'''
open(sys.argv[1],'w').write(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>What the redesign is still missing</title><style>{css}</style></head><body>{"".join(o)}</body></html>')
print(tot,dead,len(NOLINK),len(DEC))
